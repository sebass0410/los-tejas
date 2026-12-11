/* ============================================================
   POST /api/webhook — Notificaciones de Mercado Pago (Orders API)
   ------------------------------------------------------------
   Reglas implementadas (en este orden):
   1) FIRMA: valida `x-signature` con el manifest oficial
      `id:<data.id>;request-id:<x-request-id>;ts:<ts>;`.
      Si no valida → 401 y no se toca la base.
      El id puede llegar en MAYÚSCULAS (ORD01… / PAY01…); la firma
      se calcula en minúsculas según la doc.
   2) IDEMPOTENCIA: no se procesa dos veces el mismo evento
      (request_id único) ni dos veces el mismo pago
      (payment_id como PK de la tabla pagos).
   3) ESTADO REAL: el evento NO es la prueba de pago. Se consulta
      la orden/pago en la API de MP y se confirma según esa respuesta.
   4) RESPUESTA RÁPIDA con 200 para que MP no reintente.

   Eventos manejados:
   - type "order"   → data.id = id de la orden de MP  (GET /v1/orders/{id})
   - type "payment" → data.id = id del pago           (GET /v1/payments/{id})
   - merchant_order (formato clásico) → se ignora con 200 (no aplica a Orders)
   ============================================================ */

'use strict';

const { validarFirma } = require('./_lib/firma');
const { env, ErrorHttp } = require('./_lib/env');
const { consulta } = require('./_lib/db');
const {
  consultarOrdenMP,
  consultarPagoMP,
  ESTADOS_ACREDITADOS,
} = require('./_lib/mercadopago');
const { confirmarPago } = require('./_lib/ordenes');
const { enviar, metodoNoPermitido, responderError } = require('./_lib/respuesta');

function recibirBody(req) {
  return new Promise((resolve, reject) => {
    let datos = '';
    req.on('data', (chunk) => {
      datos += chunk;
      if (datos.length > 1_000_000) reject(new Error('Body demasiado grande'));
    });
    req.on('end', () => {
      try {
        resolve(datos ? JSON.parse(datos) : {});
      } catch (e) {
        resolve(null);
      }
    });
    req.on('error', reject);
  });
}

/* Registra el evento. Devuelve true si es duplicado ya visto.

   ATOMICIDAD Y CONCURRENCIA:
   Se usa el índice único PARCIAL `idx_webhook_unico`
   (UNIQUE (origen, request_id) WHERE request_id IS NOT NULL) junto con
   `ON CONFLICT (origen, request_id) WHERE request_id IS NOT NULL`.
   PostgreSQL EXIGE repetir el predicado del índice parcial en el
   ON CONFLICT (sin él falla con 42P10).

   Por qué NO `INSERT ... WHERE NOT EXISTS`: entre el SELECT y el INSERT
   dos notificaciones simultáneas pueden ver "no existe" y ambas insertar
   (condición de carrera). El ON CONFLICT delega la exclusión al índice
   único, que es atómico a nivel de fila.

   Si request_id es NULL (algunos eventos no lo traen), el índice parcial
   NO aplica y se registra siempre: no hay duplicado que detectar. */
async function registrarWebhook({ requestId, tipo, accion, recursoId, firmaOk }) {
  try {
    const { rowCount } = await consulta(
      `INSERT INTO webhooks (origen, request_id, tipo, accion, recurso_id, firma_ok, procesado)
       VALUES ('mercadopago', $1, $2, $3, $4, $5, FALSE)
       ON CONFLICT (origen, request_id) WHERE request_id IS NOT NULL
       DO NOTHING`,
      [requestId || null, tipo || null, accion || null, recursoId || null, firmaOk]
    );
    /* rowCount 0 = el índice rechazó la fila (evento duplicado). */
    return rowCount === 0;
  } catch (e) {
    /* Si falla el log, se anota DE FORMA VISIBLE pero no se bloquea el
       cobro. Sin este log un ataque de reenvío pasaría inadvertido. */
    console.error('[webhook] ERROR al registrar el evento:', e.message);
    return false;
  }
}

async function marcarProcesado({ requestId, detalle }) {
  try {
    await consulta(
      `UPDATE webhooks SET procesado = TRUE, detalle = $2 WHERE request_id = $1`,
      [requestId || null, detalle || '']
    );
  } catch (_) {
    /* opcional */
  }
}

/* ============================================================
   ESTADO REAL DEL PAGO (Orders API)
   ------------------------------------------------------------
   En Orders, el pago vive en `transactions.payments[]`. El ejemplo
   oficial muestra que `total_amount` es OTRAS COSAS (monto solicitado)
   y puede diferir del pagado:
       "total_amount": "50.00", "total_paid_amount": "200.00"
   Por eso:
     - NUNCA se usa total_amount como prueba de pago;
     - el monto pagado se toma de cada pago acreditado:
         transactions.payments[i].paid_amount ?? .amount
     - se suman solo los pagos realmente acreditados.
   ============================================================ */
const STATUS_DETAIL_ACREDITADO = 'accredited';

function detallePago(p) {
  return String(p?.status_detail || '').toLowerCase();
}

function pagoAcreditado(p) {
  const estado = String(p?.status || '').toLowerCase();
  return ESTADOS_ACREDITADOS.has(estado) && detallePago(p) === STATUS_DETAIL_ACREDITADO;
}

/* Monto único de un pago: prioriza paid_amount (realmente cobrado). */
function montoDePago(p) {
  const v = p?.paid_amount ?? p?.amount ?? 0;
  return Number(v) || 0;
}

/* Analiza el estado de la orden de MP y devuelve los datos del pago
   acreditado (si lo hay), SIN considerar total_amount. */
function analizarOrdenMP(ordenMP) {
  const pagos = Array.isArray(ordenMP?.transactions?.payments)
    ? ordenMP.transactions.payments
    : [];
  const acreditados = pagos.filter(pagoAcreditado);

  /* Si no hay pagos acreditados dentro de la orden, se intenta
     `total_paid_amount` SOLO como monto, nunca como prueba de acreditación. */
  const montoPagado = acreditados.length
    ? acreditados.reduce((acc, p) => acc + montoDePago(p), 0)
    : 0;

  const pagoRef = acreditados[0] || pagos[0] || null;

  return {
    acreditado: acreditados.length > 0,
    montoPagado,
    paymentId: pagoRef?.id ? String(pagoRef.id) : null,
    statusDetail: pagoRef ? detallePago(pagoRef) : String(ordenMP?.status || ''),
    statusOrden: String(ordenMP?.status || '').toLowerCase(),
    externalReference: ordenMP?.external_reference,
  };
}

/* Confirma una orden de MP consultada en la API. */
async function procesarOrdenMP(ordenMP) {
  const codigo = ordenMP?.external_reference;
  if (!codigo) return { ignorado: true, motivo: 'sin external_reference' };

  const info = analizarOrdenMP(ordenMP);

  /* paymentId: el pago acreditado; si aún no existe, el id de la orden
     como clave de idempotencia del evento. */
  const paymentId = info.paymentId || `order-${ordenMP.id}`;

  const res = await confirmarPago({
    paymentId,
    ordenCodigo: codigo,
    montoPagado: info.montoPagado,
    acreditado: info.acreditado,
    statusDetail: info.statusDetail,
    payload: ordenMP,
  });
  return res;
}

/* Procesa un pago consultado en la API (events type "payment"). */
async function procesarPagoMP(pago) {
  const codigo = pago?.external_reference;
  if (!codigo) return { ignorado: true, motivo: 'sin external_reference' };

  const acreditado = pagoAcreditado(pago);
  const res = await confirmarPago({
    paymentId: String(pago.id),
    ordenCodigo: codigo,
    montoPagado: acreditado ? montoDePago(pago) : 0,
    acreditado,
    statusDetail: detallePago(pago),
    payload: pago,
  });
  return res;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return metodoNoPermitido(res, 'POST');

  try {
    const url = new URL(req.url, 'http://localhost');
    const dataId = url.searchParams.get('data.id') || url.searchParams.get('data_id');

    const cuerpo = await recibirBody(req);
    if (!cuerpo) throw new ErrorHttp(400, 'Webhook con body inválido.');

    const requestId = req.headers['x-request-id'];
    const recursoEnviado = String(dataId || cuerpo?.data?.id || '');

    /* 1) FIRMA (obligatoria). */
    const firma = validarFirma({
      header: req.headers['x-signature'],
      requestId,
      dataId: recursoEnviado,
      secret: env.MP_WEBHOOK_SECRET,
    });
    if (!firma.ok) {
      console.warn('[webhook] firma inválida:', firma.motivo);
      return enviar(res, 401, { ok: false, error: 'Firma inválida.' });
    }

    const tipo = String(cuerpo.type || cuerpo.topic || '').toLowerCase();
    const accion = cuerpo.action;

    /* 2) Deduplicación por request_id. */
    const duplicado = await registrarWebhook({
      requestId,
      tipo,
      accion,
      recursoId: recursoEnviado.toLowerCase(),
      firmaOk: true,
    });
    if (duplicado) return enviar(res, 200, { ok: true, duplicado: true });

    let resultado = { ok: true };

    if (tipo === 'order') {
      /* 3) Estado REAL de la orden en MP. */
      const ordenMP = await consultarOrdenMP(recursoEnviado);
      resultado = { ok: true, ...(await procesarOrdenMP(ordenMP)) };
    } else if (tipo === 'payment') {
      const pago = await consultarPagoMP(recursoEnviado);
      resultado = { ok: true, ...(await procesarPagoMP(pago)) };
    } else {
      /* Eventos que no nos competen (p.ej. merchant_order): 200 para
         que MP no reintente indefinidamente. */
      resultado = { ok: true, ignorado: true, tipo: tipo || '(vacío)' };
    }

    await marcarProcesado({ requestId, detalle: JSON.stringify(resultado) });
    return enviar(res, 200, resultado);
  } catch (err) {
    /* 500 → MP reintenta más tarde. */
    return responderError(res, err);
  }
};

/* No parsear el body en Vercel: la firma se calcula sobre la query
   y necesitamos la request cruda. */
module.exports.config = { api: { bodyParser: false } };

/* Utilidades exportadas SOLO para pruebas automatizadas (no se usan en
   el handler ni contienen datos sensibles). */
module.exports.__pruebas = { analizarOrdenMP, pagoAcreditado, montoDePago };
