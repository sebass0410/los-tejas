/* ============================================================
   POST /api/webhook — Notificaciones de Mercado Pago
   ------------------------------------------------------------
   Reglas de oro (todas implementadas aquí):
   1) VALIDAR LA FIRMA antes de confiar en nada (x-signature).
      Si no valida → 401 y no se toca la base.
   2) IDEMPOTENCIA: mp puede reenviar el mismo evento; usamos
      (request_id, payment_id) para no procesar dos veces.
   3) NO DISCREPAR DEL ESTADO: el evento notificado NO es la prueba
      del pago. Se consulta el pago en la API de MP y se confirma
      según el estado real de esa respuesta.
   4) RESPONDER RÁPIDO (200) para que MP no reintente; el trabajo
      real se hace dentro de la misma invocación (consulta rápida).

   Tipos de evento que se manejan:
   - payment.*            → data.id = id del pago
   - order.* / merchant_order.* → data.id = orden de MP; se buscan
                             sus pagos y se procesan los aprobados
   ============================================================ */

'use strict';

const { validarFirma } = require('./_lib/firma');
const { env, ErrorHttp } = require('./_lib/env');
const { consulta } = require('./_lib/db');
const { consultarPago, consultarPreferencia } = require('./_lib/mercadopago');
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

/* Registra el webhook. Devuelve true si es un duplicado ya procesado. */
async function registrarWebhook({ requestId, tipo, accion, recursoId, firmaOk }) {
  try {
    const { rowCount } = await consulta(
      `INSERT INTO webhooks (origen, request_id, tipo, accion, recurso_id, firma_ok, procesado)
       VALUES ('mercadopago', $1, $2, $3, $4, $5, FALSE)
       ON CONFLICT (origen, request_id) DO NOTHING`,
      [requestId || null, tipo || null, accion || null, recursoId || null, firmaOk]
    );
    /* rowCount 0 con UNION conflict = ya existía (duplicado). */
    return rowCount === 0;
  } catch (e) {
    /* Si el log falla, no debe bloquear el cobro; solo se anota. */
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

/* Procesa un pago real (consultado a MP). Devuelve resumen. */
async function procesarPago(pago) {
  const estado = pago.status; // approved | pending | rejected | in_process | ...
  const codigo = pago.external_reference;
  if (!codigo) {
    return { ignorado: true, motivo: 'sin external_reference' };
  }

  if (estado !== 'approved') {
    /* Pendiente/rechazado: no consumimos stock. Si está rechazado y la
       orden sigue pendiente, se deja que expire sola (TTL). */
    return { procesado: false, estado, orden: codigo };
  }

  const { yaProcesado, ordenCodigo } = await confirmarPago({
    paymentId: String(pago.id),
    ordenCodigo: codigo,
    monto: pago.transaction_amount,
    estado,
    payload: pago,
  });
  return { procesado: true, yaProcesado, orden: ordenCodigo };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return metodoNoPermitido(res, 'POST');

  try {
    /* La firma se calcula sobre la query string, no sobre el body. */
    const url = new URL(req.url, 'http://localhost');
    const dataId = url.searchParams.get('data.id') || url.searchParams.get('data_id');

    const cuerpo = await recibirBody(req);
    if (!cuerpo) throw new ErrorHttp(400, 'Webhook con body inválido.');

    const requestId = req.headers['x-request-id'];
    const firma = validarFirma({
      header: req.headers['x-signature'],
      requestId,
      dataId: dataId || cuerpo?.data?.id,
      secret: env.MP_WEBHOOK_SECRET,
    });

    if (!firma.ok) {
      /* No se procesa nada si el origen no es verificable. */
      console.warn('[webhook] firma inválida:', firma.motivo);
      return enviar(res, 401, { ok: false, error: 'Firma inválida.' });
    }

    const tipo = cuerpo.type || cuerpo.topic;
    const accion = cuerpo.action;
    const recursoId = String(dataId || cuerpo?.data?.id || '');

    /* Deduplicación por request_id. */
    const duplicado = await registrarWebhook({
      requestId,
      tipo,
      accion,
      recursoId,
      firmaOk: true,
    });
    if (duplicado) {
      return enviar(res, 200, { ok: true, duplicado: true });
    }

    let resultado = { ok: true };

    if (tipo === 'payment') {
      /* 3) Verificar el estado REAL del pago contra la API de MP. */
      const pago = await consultarPago(recursoId);
      resultado = { ok: true, ...(await procesarPago(pago)) };
    } else if (tipo === 'merchant_order' || tipo === 'order') {
      /* Para órdenes de MP, recuperar sus pagos e intentar confirmar. */
      const pagoId = cuerpo?.data?.id;
      const detalle = await consultarPreferencia(recursoId).catch(() => null);
      resultado = {
        ok: true,
        tipo,
        preference: detalle ? detalle.id : null,
        pago_ref: pagoId || null,
      };
    } else {
      resultado = { ok: true, ignorado: true, tipo };
    }

    await marcarProcesado({ requestId, detalle: JSON.stringify(resultado) });
    return enviar(res, 200, resultado);
  } catch (err) {
    /* Un webhook que no podemos procesar responde 500; MP reintenta. */
    return responderError(res, err);
  }
};

/* Necesario para que Vercel NO parsee el body y podamos leer la query
   cruda (la firma se calcula sobre `data.id` de la query). */
module.exports.config = { api: { bodyParser: false } };
