/* ============================================================
   GET /api/orden?codigo=TEJ-...
   Devuelve el estado REAL de la orden (consultado a la base).
   El front lo usa al volver de Mercado Pago: NUNCA confía en la URL
   (?pago=exito) para mostrar "pedido confirmado".
   ============================================================ */

'use strict';

const { obtenerOrdenPorCodigo } = require('./_lib/ordenes');
const { ErrorHttp } = require('./_lib/env');
const { enviar, preflight, metodoNoPermitido, responderError } = require('./_lib/respuesta');

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return preflight(res);
  if (req.method !== 'GET') return metodoNoPermitido(res, 'GET');

  try {
    const url = new URL(req.url, 'http://localhost');
    const codigo = String(url.searchParams.get('codigo') || '').trim();
    if (!/^TEJ-[A-Z0-9]+-[A-Z0-9]+$/i.test(codigo)) {
      throw new ErrorHttp(400, 'Código de orden inválido.');
    }

    const orden = await obtenerOrdenPorCodigo(codigo);
    if (!orden) throw new ErrorHttp(404, 'La orden no existe.');

    return enviar(res, 200, {
      ok: true,
      orden: {
        codigo: orden.codigo,
        estado: orden.estado,
        total: Number(orden.total),
        moneda: orden.moneda,
        creado_en: orden.creado_en,
        expira_en: orden.expira_en,
      },
      items: orden.items.map((i) => ({
        nombre: i.nombre,
        talle: i.talle,
        cantidad: Number(i.cantidad),
        precio_unitario: Number(i.precio_unitario),
      })),
    });
  } catch (err) {
    return responderError(res, err);
  }
};
