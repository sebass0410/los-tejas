/* ============================================================
   UTILIDADES COMUNES PARA LAS FUNCIONES DE VERCEL
   ============================================================ */

'use strict';

const { ErrorHttp } = require('./env');

/* Responde en JSON con CORS mínimo (la app es del mismo origen, pero
   ayuda al probar desde herramientas). */
function enviar(res, status, datos) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', process.env.APP_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.end(JSON.stringify(datos));
}

/* Manejo de OPTIONS (preflight) y de métodos no permitidos. */
function preflight(res) {
  res.statusCode = 204;
  res.setHeader('Access-Control-Allow-Origin', process.env.APP_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.end();
}

function metodoNoPermitido(res, permitido) {
  res.setHeader('Allow', permitido);
  enviar(res, 405, { ok: false, error: `Método no permitido. Usa ${permitido}.` });
}

/* Convierte errores en respuesta JSON. Nunca expone stacks al cliente. */
function responderError(res, err) {
  if (err instanceof ErrorHttp) {
    return enviar(res, err.status, {
      ok: false,
      error: err.message,
      detalle: err.detalle || undefined,
    });
  }
  console.error('[api] error inesperado:', err && (err.stack || err.message));
  return enviar(res, 500, { ok: false, error: 'Error interno del servidor.' });
}

module.exports = { enviar, preflight, metodoNoPermitido, responderError };
