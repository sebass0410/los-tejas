/* ============================================================
   GET /api/estado
   Informa al frontend si el pago en línea está operativo y en qué
   modo. NUNCA expone valores de credenciales: solo booleanos y el
   modo efectivo ('test' | 'production').
   ============================================================ */

'use strict';

const { env } = require('./_lib/env');
const { enviar, preflight, metodoNoPermitido, responderError } = require('./_lib/respuesta');

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return preflight(res);
  if (req.method !== 'GET') return metodoNoPermitido(res, 'GET');

  try {
    const configurado = Boolean(
      env.DATABASE_URL && env.MP_ACCESS_TOKEN && env.MP_WEBHOOK_SECRET
    );
    /* Solo booleanos: nunca los valores ni longitudes que permitan
       reconstruir el secreto. */
    const qaTokenPresente = Boolean((process.env.QA_CHECKOUT_TOKEN || '').trim());

    return enviar(res, 200, {
      ok: true,
      /* Candados de configuración (solo nombres, nunca valores). */
      config: {
        base_de_datos: Boolean(env.DATABASE_URL),
        mercadopago: Boolean(env.MP_ACCESS_TOKEN),
        webhook_secreto: Boolean(env.MP_WEBHOOK_SECRET),
        /* ¿Existe el candado QA? (solo boolean) */
        qa_token: qaTokenPresente,
      },
      /* ¿Se puede iniciar un pago real o de prueba ahora? */
      pago_habilitado: configurado,
      modo: env.MODO_EFECTIVO,
      es_prueba: env.MODO_EFECTIVO === 'test',
    });
  } catch (err) {
    return responderError(res, err);
  }
};
