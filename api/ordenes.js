/* ============================================================
   POST /api/ordenes
   Crea una ORDEN PENDIENTE y RESERVA stock (TTL 15 min).
   No cobra: el cobro lo inicia /api/checkout.
   ============================================================ */

'use strict';

const { leerCuerpo, validarComprador, validarItems } = require('./_lib/validacion');
const { crearOrden } = require('./_lib/ordenes');
const { ErrorHttp, requerirFlujoPermitido } = require('./_lib/env');
const { enviar, preflight, metodoNoPermitido, responderError } = require('./_lib/respuesta');

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return preflight(res);
  if (req.method !== 'POST') return metodoNoPermitido(res, 'POST');

  try {
    /* Mismo candado que /api/checkout: en modo prueba, solo operadores. */
    if (!requerirFlujoPermitido(req)) {
      throw new ErrorHttp(
        403,
        'La compra en línea todavía no está disponible al público.',
        'Está en modo de pruebas y deshabilitado para visitantes.'
      );
    }

    const cuerpo = leerCuerpo(req);
    const comprador = validarComprador(cuerpo.comprador);
    const items = validarItems(cuerpo.items);

    const { orden, lineas } = await crearOrden({ items, comprador });

    return enviar(res, 201, {
      ok: true,
      orden: {
        codigo: orden.codigo,
        estado: orden.estado,
        total: Number(orden.total),
        moneda: orden.moneda,
        expira_en: orden.expira_en,
      },
      items: lineas.map((l) => ({
        producto_id: l.producto_id,
        variante_id: l.variante_id,
        nombre: l.nombre,
        talle: l.talle,
        cantidad: l.cantidad,
        precio_unitario: l.precio_unitario,
      })),
    });
  } catch (err) {
    return responderError(res, err);
  }
};
