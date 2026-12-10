/* ============================================================
   CLIENTE DE MERCADO PAGO — Checkout Pro
   ------------------------------------------------------------
   Usa `fetch` nativo (Node 18+, que es lo que corre Vercel) para
   no añadir el SDK como dependencia. Endpoints oficiales:

     POST https://api.mercadopago.com/checkout/preferences   (crear)
     GET  https://api.mercadopago.com/v1/payments/{id}      (consultar)

   Autenticación: header `Authorization: Bearer <ACCESS_TOKEN>`.
   El token es SECRETO y solo vive en el servidor (variable de entorno).
   ============================================================ */

'use strict';

const { env, requerirCredencialesPago, ErrorHttp } = require('./env');

const API = 'https://api.mercadopago.com';

/* Construye el payload de la preferencia a partir de la orden ya
   validada en el servidor. Los precios vienen de la base, nunca del
   navegador. */
function construirPreferencia({ orden, lineas, urlBase, correo }) {
  const items = lineas.map((l) => ({
    id: l.variante_id,
    title: l.talle ? `${l.nombre} (Talle ${l.talle})` : l.nombre,
    description: `Los Tejas Punk · ${l.producto_id}`,
    quantity: l.cantidad,
    currency_id: 'COP',
    unit_price: l.precio_unitario,
  }));

  /* Back URLs: a dónde vuelve el cliente tras pagar. */
  const backUrls = {
    success: `${urlBase}/?pago=exito&orden=${orden.codigo}`,
    pending: `${urlBase}/?pago=pendiente&orden=${orden.codigo}`,
    failure: `${urlBase}/?pago=error&orden=${orden.codigo}`,
  };

  return {
    items,
    payer: {
      email: correo || orden.comprador?.correo || undefined,
      name: orden.comprador?.nombre || undefined,
    },
    back_urls: backUrls,
    auto_return: 'approved',
    /* `external_reference` es el puente entre la preferencia y nuestra
       orden: el webhook la usa para saber qué orden se está pagando. */
    external_reference: orden.codigo,
    notification_url: `${urlBase}/api/webhook`,
    statement_descriptor: 'LOS TEJAS PUNK',
    /* Expira igual que la reserva de stock (15 min por defecto). */
    expires: true,
    expiration_date_from: new Date().toISOString(),
    expiration_date_to: new Date(Date.now() + env.RESERVA_MINUTOS * 60_000).toISOString(),
  };
}

/* Crea la preferencia y devuelve { id, init_point, sandbox_init_point }. */
async function crearPreferencia(payload) {
  const token = requerirCredencialesPago();
  let res;
  try {
    res = await fetch(`${API}/checkout/preferences`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
  } catch (e) {
    throw new ErrorHttp(502, 'No se pudo contactar a Mercado Pago.', e.message);
  }

  const texto = await res.text();
  let datos = null;
  try {
    datos = texto ? JSON.parse(texto) : null;
  } catch (_) {
    datos = null;
  }

  if (!res.ok) {
    /* No filtrar el token ni datos sensibles en el mensaje. */
    const mensaje = datos?.message || datos?.error || 'Error al crear la preferencia.';
    throw new ErrorHttp(502, 'Mercado Pago rechazó la preferencia.', {
      status: res.status,
      mensaje,
      causas: datos?.cause || datos?.errors || null,
    });
  }

  return {
    id: datos.id,
    init_point: datos.init_point,
    sandbox_init_point: datos.sandbox_init_point,
    /* En modo test devolvemos el sandbox; en producción, el real. */
    url_pago: env.esProduccion ? datos.init_point : datos.sandbox_init_point || datos.init_point,
  };
}

/* Consulta un pago por id. Devuelve el objeto oficial de MP. */
async function consultarPago(paymentId) {
  const token = requerirCredencialesPago();
  const res = await fetch(`${API}/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const texto = await res.text().catch(() => '');
    throw new ErrorHttp(502, 'No se pudo consultar el pago en Mercado Pago.', {
      status: res.status,
      detalle: texto.slice(0, 300),
    });
  }
  return res.json();
}

/* Consulta una preferencia (para obtener los pagos asociados). */
async function consultarPreferencia(preferenceId) {
  const token = requerirCredencialesPago();
  const res = await fetch(
    `${API}/checkout/preferences/${encodeURIComponent(preferenceId)}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) {
    throw new ErrorHttp(502, 'No se pudo consultar la preferencia en Mercado Pago.', {
      status: res.status,
    });
  }
  return res.json();
}

module.exports = {
  construirPreferencia,
  crearPreferencia,
  consultarPago,
  consultarPreferencia,
};
