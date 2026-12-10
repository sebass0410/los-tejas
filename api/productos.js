/* ============================================================
   GET /api/productos
   Catálogo con disponibilidad REAL (leída de la base si hay conexión;
   si no, se cae al catálogo estático del servidor para no romper el
   front). El navegador nunca es fuente de verdad de precios.
   ============================================================ */

'use strict';

const { catalogoPublico } = require('./_lib/catalogo');
const { env } = require('./_lib/env');
const { consulta } = require('./_lib/db');
const { enviar, preflight, metodoNoPermitido, responderError } = require('./_lib/respuesta');

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return preflight(res);
  if (req.method !== 'GET') return metodoNoPermitido(res, 'GET');

  try {
    const productos = catalogoPublico();

    /* Si hay base configurada, sobreescribimos la disponibilidad por
       variante con el stock real (total - reservado). */
    if (env.DATABASE_URL) {
      try {
        const { rows } = await consulta(
          `SELECT id, stock_total, stock_reservado FROM variantes`
        );
        const stockReal = new Map(
          rows.map((r) => [
            r.id,
            Number(r.stock_total) - Number(r.stock_reservado),
          ])
        );
        for (const p of productos) {
          for (const v of p.variantes) {
            if (stockReal.has(v.id)) {
              const disponible = stockReal.get(v.id);
              v.stock = disponible;
              v.disponible = disponible > 0 || p.preventa;
            }
          }
        }
      } catch (e) {
        /* No romper el front si la base falla: se devuelve el catálogo
           estático con un aviso interno. */
        console.warn('[productos] no se pudo leer stock real:', e.message);
      }
    }

    return enviar(res, 200, { ok: true, moneda: 'COP', productos });
  } catch (err) {
    return responderError(res, err);
  }
};
