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
  estaPagado,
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

/* Registra el evento. Devuelve true si es duplicado ya visto. */
async function registrarWebhook({ requestId, tipo, accion, recursoId, firmaOk }) {
  try {
    const { rowCount } = await consulta(
      `INSERT INTO webhooks (origen, request_id, tipo, accion, recurso_id, firma_ok, procesado)
       VALUES ('mercadopago', $1, $2, $3, $4, $5, FALSE)
       ON CONFLICT (origen, request_id) DO NOTHING`,
      [requestId || null, tipo || null, accion || null, recursoId || null, firmaOk]
    );
    return rowCount === 0;
  } catch (e) {
    console.warn('[webhook] no se pudo registrar el evento:', e.message);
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

/* Confirma una orden de MP consultada en la API. */
async function procesarOrdenMP(ordenMP) {
  const estado = String(ordenMP.status || '').toLowerCase();
  const codigo = ordenMP.external_reference;
  if (!codigo) return { ignorado: true, motivo: 'sin external_reference' };

  if (!estaPagado(estado)) {
    /* pending / action_required / failed: no se toca el stock.
       Si falla, la reserva se libera sola al vencer el TTL. */
    return { procesado: false, estado, orden: codigo };
  }

  /* Monto pagado: `total_paid_amount` o `total_amount`. */
  const monto = Number(ordenMP.total_paid_amount ?? ordenMP.total_amount ?? 0);

  /* Id del pago asociado (para la tabla pagos / idempotencia). */
  const pagos = ordenMP.transactions?.payments || [];
  const pago = pagos.find((p) => estaPagado(p.status)) || pagos[0] || null;
  const paymentId = pago?.id
    ? String(pago.id)
    : `order-${ordenMP.id}`; /* respaldo si aún no hay payment */

  const res = await confirmarPago({
    paymentId,
    ordenCodigo: codigo,
    monto,
    estado,
    payload: ordenMP,
  });
  return { procesado: true, ...res, estado };
}

/* Procesa un pago consultado en la API (events type "payment"). */
async function procesarPagoMP(pago) {
  const estado = String(pago.status || '').toLowerCase();
  const codigo = pago.external_reference;
  if (!codigo) return { ignorado: true, motivo: 'sin external_reference' };
  if (!estaPagado(estado)) {
    return { procesado: false, estado, orden: codigo };
  }
  const res = await confirmarPago({
    paymentId: String(pago.id),
    ordenCodigo: codigo,
    monto: Number(pago.transaction_amount || 0),
    estado,
    payload: pago,
  });
  return { procesado: true, ...res, estado };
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
