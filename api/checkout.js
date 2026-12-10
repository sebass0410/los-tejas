/* ============================================================
   POST /api/checkout
   Crea la orden en la Orders API de Mercado Pago y devuelve la
   URL de Checkout Pro a la que redirigir al comprador.

   Cuerpo: { ordenCodigo }
   Respuesta: { ok, url_checkout, orden, total, moneda, modo }
   ============================================================ */

'use strict';

const { leerCuerpo } = require('./_lib/validacion');
const { obtenerOrdenPorCodigo, guardarPreferencia } = require('./_lib/ordenes');
const { construirOrdenMP, crearOrdenMP } = require('./_lib/mercadopago');
const {
  env,
  urlBase,
  ErrorHttp,
  requerirFlujoPermitido,
} = require('./_lib/env');
const { enviar, preflight, metodoNoPermitido, responderError } = require('./_lib/respuesta');

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return preflight(res);
  if (req.method !== 'POST') return metodoNoPermitido(res, 'POST');

  try {
    /* CANDADO: en modo prueba, solo un operador con el token QA puede
       generar el checkout. Los visitantes públicos nunca cobran. */
    if (!requerirFlujoPermitido(req)) {
      throw new ErrorHttp(
        403,
        'El pago en línea todavía no está disponible al público.',
        'Está en modo de pruebas y deshabilitado para visitantes.'
      );
    }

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

    const payload = construirOrdenMP({
      orden,
      lineas,
      urlBase: urlBase(req),
    });

    const ordenMP = await crearOrdenMP(payload);
    /* Se reutiliza la columna preference_id para guardar el id de la
       orden de Mercado Pago (mismo papel: enlazar nuestra orden con MP). */
    await guardarPreferencia(orden.id, ordenMP.id);

    return enviar(res, 200, {
      ok: true,
      orden: orden.codigo,
      orden_mp: ordenMP.id,
      estado_mp: ordenMP.status,
      total: Number(orden.total),
      moneda: orden.moneda,
      url_checkout: ordenMP.checkout_url,
      modo: env.MODO_EFECTIVO,
    });
  } catch (err) {
    return responderError(res, err);
  }
};
