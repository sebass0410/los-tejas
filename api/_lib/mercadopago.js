/* ============================================================
   CLIENTE DE MERCADO PAGO — Orders API + Checkout Pro
   ------------------------------------------------------------
   Usa `fetch` nativo (Node 18+, el que corre Vercel): sin SDK.

   Flujo elegido (Orders API, modo redirect a Checkout Pro):
     1) POST /v1/orders  → devuelve { id, status, checkout_url }
     2) El comprador se redirige a `checkout_url`.
     3) Mercado Pago envía webhooks:
          type "order"   (data.id = id de la orden de MP)
          type "payment" (data.id = id del pago)
     4) Antes de confirmar, se CONSULTA el estado real:
          GET /v1/orders/{order_id}
          GET /v1/payments/{payment_id}

   Autenticación: Authorization: Bearer <ACCESS_TOKEN> (solo servidor).

   Docs oficiales:
     - Crear orden:  POST /v1/orders
     - Consultar:    GET  /v1/orders/{order_id}
     - IDs de MP pueden venir EN MAYÚSCULAS (ORD01JQ… / PAY01…); para
       firmas y comparaciones se normalizan a minúsculas.
   ============================================================ */

'use strict';

const { env, requerirCredencialesPago, ErrorHttp } = require('./env');

const API = 'https://api.mercadopago.com';

/* Estados de orden/pago de MP que cuentan como PAGO ACREDITADO.
   (Nombrado también ESTADOS_ACREDITADOS para claridad del webhook.) */
const ESTADOS_PAGADOS = new Set(['processed', 'paid', 'approved']);

function ventaRequestInit(token, method, body, idempotencyKey) {
  return {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      /* Mercado Pago exige X-Idempotency-Key (UUID único) en POST /v1/orders.
         Evita crear órdenes duplicadas si se reintenta la petición. */
      ...(idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  };
}

/* Traduce una respuesta de MP a JSON sin filtrar detalles sensibles. */
async function leerRespuesta(res, contexto) {
  const texto = await res.text();
  let datos = null;
  try {
    datos = texto ? JSON.parse(texto) : null;
  } catch (_) {
    datos = null;
  }
  if (!res.ok) {
    const mensaje =
      datos?.message || datos?.error || (texto || '').slice(0, 240) || 'Error de Mercado Pago.';
    throw new ErrorHttp(502, `${contexto}: Mercado Pago respondió ${res.status}.`, {
      status: res.status,
      mensaje,
      causas: datos?.cause || datos?.errors || null,
    });
  }
  return datos;
}

/* ------------------------------------------------------------
   Construye el cuerpo de la orden de MP a partir de la orden ya
   validada en el servidor. Los precios salen de nuestro catálogo,
   nunca del navegador.
   ------------------------------------------------------------ */
function construirOrdenMP({ orden, lineas, urlBase }) {
  const items = lineas.map((l) => ({
    /* Campos que la doc exige por ítem: title, quantity y unit_price.
       `external_code` es opcional y nos sirve para cruzar con inventario.
       No se envía `currency_id` (no forma parte del cuerpo documentado;
       la moneda se toma de la cuenta de Mercado Pago). */
    external_code: l.variante_id,
    title: l.talle ? `${l.nombre} (Talle ${l.talle})` : l.nombre,
    description: `Los Tejas Punk · ${l.producto_id}`,
    category_id: 'clothing',
    quantity: l.cantidad,
    unit_price: l.precio_unitario,
  }));

  return {
    /* `online`: único tipo válido para Checkout Pro. */
    type: 'online',
    /* `manual`: ÚNICO valor válido para Checkout Pro.
       (Con `automatic` Mercado Pago responde 400 invalid_processing_mode.) */
    processing_mode: 'manual',
    external_reference: orden.codigo,
    /* El total debe ser la suma de unit_price × quantity (COP, entero). */
    total_amount: String(orden.total),
    items,
    payer: {
      /* `payer.email` es OBLIGATORIO si se envía el objeto `payer`. */
      email: orden.comprador?.correo,
      name: orden.comprador?.nombre || undefined,
    },
    config: {
      online: {
        /* A dónde vuelve el comprador tras pagar. */
        back_urls: {
          success: `${urlBase}/?pago=exito&orden=${orden.codigo}`,
          pending: `${urlBase}/?pago=pendiente&orden=${orden.codigo}`,
          failure: `${urlBase}/?pago=error&orden=${orden.codigo}`,
        },
        /* Notificaciones de esta orden (además de la config global). */
        notification_url: `${urlBase}/api/webhook`,
        /* `auto_return` solo aplica cuando hay back_urls públicas. */
        auto_return: 'approved',
      },
    },
  };
}

/* Crea la orden en MP y devuelve { id, status, checkout_url, sandbox_url }. */
async function crearOrdenMP(payload) {
  const token = requerirCredencialesPago();
  /* X-Idempotency-Key obligatorio en POST /v1/orders. Un UUID por intento:
     si el comprador reintenta con el mismo payload, MP no duplica la orden. */
  const idempotencyKey = require('crypto').randomUUID();
  let res;
  try {
    res = await fetch(
      `${API}/v1/orders`,
      ventaRequestInit(token, 'POST', payload, idempotencyKey)
    );
  } catch (e) {
    throw new ErrorHttp(502, 'No se pudo contactar a Mercado Pago.', e.message);
  }
  const datos = await leerRespuesta(res, 'Crear orden');

  /* `checkout_url` es la página de Checkout Pro a la que se redirige.
     En pruebas MP puede dar además `sandbox_url`; se prefiere en modo test. */
  const checkoutUrl = env.esProduccion
    ? datos.checkout_url
    : datos.sandbox_url || datos.checkout_url;

  if (!checkoutUrl) {
    throw new ErrorHttp(502, 'Mercado Pago no devolvió una URL de checkout.', {
      status: datos.status,
      mensaje: 'Falta checkout_url en la respuesta.',
    });
  }

  return {
    id: datos.id,
    status: datos.status,
    checkout_url: checkoutUrl,
    checkout_url_real: datos.checkout_url,
    sandbox_url: datos.sandbox_url || null,
  };
}

/* Consulta una orden por id (GET /v1/orders/{id}). */
async function consultarOrdenMP(orderId) {
  const token = requerirCredencialesPago();
  const res = await fetch(
    `${API}/v1/orders/${encodeURIComponent(orderId)}`,
    ventaRequestInit(token, 'GET')
  );
  return leerRespuesta(res, 'Consultar orden');
}

/* Consulta un pago por id (GET /v1/payments/{id}). */
async function consultarPagoMP(paymentId) {
  const token = requerirCredencialesPago();
  const res = await fetch(
    `${API}/v1/payments/${encodeURIComponent(paymentId)}`,
    ventaRequestInit(token, 'GET')
  );
  return leerRespuesta(res, 'Consultar pago');
}

/* Indica si el estado de una orden/pago equivale a "pagado". */
function estaPagado(estado) {
  return ESTADOS_PAGADOS.has(String(estado || '').toLowerCase());
}

module.exports = {
  construirOrdenMP,
  crearOrdenMP,
  consultarOrdenMP,
  consultarPagoMP,
  consultarPago: consultarPagoMP, // compatibilidad con el nombre anterior
  estaPagado,
  ESTADOS_PAGADOS,
  ESTADOS_ACREDITADOS: ESTADOS_PAGADOS,
};
