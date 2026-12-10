/* ============================================================
   GET /api/diag-mp  (TEMPORAL — se elimina tras diagnosticar)
   ------------------------------------------------------------
   Envía una orden de prueba a la Orders API de Mercado Pago y
   devuelve ÚNICAMENTE información técnica depurada:
     - el payload enviado (sin datos personales),
     - status, error y cause[].code/description que devuelve MP.
   No devuelve tokens, cabeceras ni datos del comprador.
   Protegido por el candado QA (x-qa-token) y solo en modo test.
   ============================================================ */

'use strict';

const { requerirFlujoPermitido, env, urlBase, ErrorHttp } = require('./_lib/env');
const { construirOrdenMP, crearOrdenMP } = require('./_lib/mercadopago');
const { enviar, preflight, metodoNoPermitido, responderError } = require('./_lib/respuesta');

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return preflight(res);
  if (req.method !== 'GET') return metodoNoPermitido(res, 'GET');

  try {
    /* Informe de autorización (solo booleanos + hash corto, sin valores).
       El hash permite comparar configurado vs recibido sin exponer el
       secreto (sha256 truncado a 8 hex). */
    const crypto = require('crypto');
    const sha8 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 8);
    const configurado = String(process.env.QA_CHECKOUT_TOKEN || '').replace(/\s+/g, '');
    const enviado = String(req.headers['x-qa-token'] || '').replace(/\s+/g, '');
    const informe = {
      token_configurado: configurado.length > 0,
      token_recibido: enviado.length > 0,
      longitudes_coinciden: configurado.length > 0 && enviado.length > 0 && configurado.length === enviado.length,
      longitud_configurada: configurado.length,
      longitud_recibida: enviado.length,
      hash_configurado: configurado ? sha8(configurado) : null,
      hash_recibido: enviado ? sha8(enviado) : null,
    };

    if (!requerirFlujoPermitido(req)) {
      return enviar(res, 403, {
        ok: false,
        error: 'Autorizacion QA rechazada.',
        informe,
      });
    }
    if (env.esProduccion) {
      throw new ErrorHttp(403, 'Diagnóstico deshabilitado fuera de modo test.');
    }

    /* Payload mínimo de prueba: 1 pin de $15.000. */
    const orden = {
      codigo: 'TEJ-DIAG-0001',
      total: 15000,
      comprador: { nombre: 'Prueba Tecnica', correo: 'test_user_diag@testuser.com' },
    };
    const lineas = [
      {
        producto_id: 'p7',
        variante_id: 'p7-u',
        nombre: 'Pin Los Tejas Punk',
        talle: null,
        cantidad: 1,
        precio_unitario: 15000,
      },
    ];

    const payload = construirOrdenMP({ orden, lineas, urlBase: urlBase(req) });

    try {
      const r = await crearOrdenMP(payload);
      return enviar(res, 200, {
        ok: true,
        resultado: 'creada',
        orden_mp: r.id,
        estado_mp: r.status,
        payload_enviado: payload,
      });
    } catch (e) {
      const d = e.detalle || {};
      return enviar(res, 200, {
        ok: false,
        resultado: 'rechazada_por_mp',
        http: e.status,
        mensaje: e.message,
        mp_status: d.status,
        mp_mensaje: d.mensaje,
        causas: d.causas,
        payload_enviado: payload,
      });
    }
  } catch (err) {
    return responderError(res, err);
  }
};
