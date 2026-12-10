/* ============================================================
   POST /api/checkout
   Inicia el Checkout Pro de Mercado Pago para una orden existente.

   Cuerpo: { ordenCodigo }
   Respuesta: { ok, url_pago, preference_id, modo }
   ============================================================ */

'use strict';

const { leerCuerpo } = require('./_lib/validacion');
const { obtenerOrdenPorCodigo, guardarPreferencia } = require('./_lib/ordenes');
const { construirPreferencia, crearPreferencia } = require('./_lib/mercadopago');
const { env, urlBase, ErrorHttp } = require('./_lib/env');
const { enviar, preflight, metodoNoPermitido, responderError } = require('./_lib/respuesta');

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return preflight(res);
  if (req.method !== 'POST') return metodoNoPermitido(res, 'POST');

  try {
    const cuerpo = leerCuerpo(req);
    const ordenCodigo = String(cuerpo.ordenCodigo || '').trim();
    if (!/^TEJ-[A-Z0-9]+-[A-Z0-9]+$/i.test(ordenCodigo)) {
      throw new ErrorHttp(400, 'Código de orden inválido.');
    }

    const orden = await obtenerOrdenPorCodigo(ordenCodigo);
    if (!orden) throw new ErrorHttp(404, 'La orden no existe.');
    if (orden.estado !== 'pendiente') {
      throw new ErrorHttp(409, `La orden está ${orden.estado}; no se puede pagar.`);
    }
    /* Si la reserva ya expiró, no se permite pagar (el stock ya se liberó). */
    if (new Date(orden.expira_en).getTime() < Date.now()) {
      throw new ErrorHttp(409, 'La reserva de stock expiró. Vuelve a armar el carrito.');
    }

    const lineas = orden.items.map((i) => ({
      producto_id: i.producto_id,
      variante_id: i.variante_id,
      nombre: i.nombre,
      talle: i.talle,
      cantidad: Number(i.cantidad),
      precio_unitario: Number(i.precio_unitario),
    }));

    const payload = construirPreferencia({
      orden,
      lineas,
      urlBase: urlBase(req),
      correo: orden.comprador?.correo,
    });

    const preferencia = await crearPreferencia(payload);
    await guardarPreferencia(orden.id, preferencia.id);

    return enviar(res, 200, {
      ok: true,
      orden: orden.codigo,
      total: Number(orden.total),
      moneda: orden.moneda,
      preference_id: preferencia.id,
      url_pago: preferencia.url_pago,
      /* Para que el front muestre "modo prueba" con claridad. */
      modo: env.MODO_EFECTIVO,
    });
  } catch (err) {
    return responderError(res, err);
  }
};
