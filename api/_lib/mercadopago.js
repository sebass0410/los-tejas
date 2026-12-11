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

/* ============================================================
   PAYLOAD DE LA ORDEN (Checkout Pro · Orders API)
   ------------------------------------------------------------
   Reglas que impone el esquema de POST /v1/orders y que Mercado
   Pago devuelve como `unsupported_properties` / `property_type`
   cuando se violan:

   - `unit_price` y `total_amount` son STRINGS decimales, no números.
     En COP se envían como ENTEROS sin decimales: "15000".
     Mercado Pago rechaza el patrón decimal con `property_value` /
     `does not match pattern` para pesos colombianos.
   - `payer` admite SOLO `email` (no `name`).
   - `config.online` admite `success_url`, `failure_url`, `pending_url`
     y `auto_return` (NO `back_urls` ni `notification_url`).
     Las notificaciones se configuran en el PANEL de Mercado Pago.
   - `processing_mode` debe ser "manual" para Checkout Pro.
   IMPORTANTE: los montos que llegan DESDE Mercado Pago (webhook) sí
   pueden traer decimales ("15000.00"); eso no cambia aquí.
   ============================================================ */

/* Convierte un precio en COP a STRING ENTERO (sin decimales).
   COP no usa centavos en la práctica: 15000 -> "15000".
   Si el valor trae decimales, se redondea al peso más cercano. */
function aMonto(valor) {
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 0) {
    throw new ErrorHttp(400, `Monto inválido para Mercado Pago: ${valor}`);
  }
  if (!Number.isInteger(n)) {
    /* Se acepta el valor pero se normaliza: COP se cobra por pesos enteros. */
    return String(Math.round(n));
  }
  return String(n);
}

/* Convierte "cuánto falta hasta `fecha`" en una DURACIÓN ISO 8601.
   `expiration_time` acepta duraciones (P1D, PT20M), no fechas.
   Devuelve al menos "PT1M" para no enviar un valor ya vencido. */
function duracionHasta(fecha) {
  const ms = new Date(fecha).getTime() - Date.now();
  const minutos = Math.max(1, Math.ceil(ms / 60000));
  return `PT${minutos}M`;
}

function construirOrdenMP({ orden, lineas, urlBase }) {
  const items = lineas.map((l) => ({
    /* `external_code` permite cruzar el ítem con nuestro inventario. */
    external_code: l.variante_id,
    title: l.talle ? `${l.nombre} (Talle ${l.talle})` : l.nombre,
    description: `Los Tejas Punk · ${l.producto_id}`,
    category_id: 'clothing',
    quantity: l.cantidad,
    /* STRING ENTERO obligatorio en COP (no number, no decimales). */
    unit_price: aMonto(l.precio_unitario),
  }));

  /* total_amount = suma exacta de unit_price × quantity, como entero. */
  const suma = lineas.reduce(
    (acc, l) => acc + Number(l.precio_unitario) * Number(l.cantidad),
    0
  );
  const sumaEntera = Math.round(suma);
  if (sumaEntera !== Math.round(Number(orden.total))) {
    throw new ErrorHttp(
      500,
      'El total de la orden no coincide con la suma de sus ítems.',
      { suma: sumaEntera, total: orden.total }
    );
  }

  return {
    type: 'online',
    /* Único valor válido para Checkout Pro. */
    processing_mode: 'manual',
    external_reference: orden.codigo,
    total_amount: aMonto(sumaEntera),
    items,
    payer: {
      /* `payer` SOLO admite `email` en este esquema. */
      email: orden.comprador?.correo,
    },
    /* URLs de retorno según la referencia oficial de Checkout Pro
       (Orders API): van en config.online con los nombres exactos
       success_url, failure_url y pending_url. NO existe `back_urls`
       (ese nombre era del esquema de Preferencias) ni `callback_url`
       (no es un campo de POST /v1/orders).
       Las notificaciones (webhook) se configuran en el panel de MP. */
    config: {
      online: {
        success_url: `${urlBase}/?pago=exito&orden=${orden.codigo}`,
        failure_url: `${urlBase}/?pago=error&orden=${orden.codigo}`,
        pending_url: `${urlBase}/?pago=pendiente&orden=${orden.codigo}`,
        auto_return: 'approved',
      },
    },
    /* Vencimiento del checkout COORDINADO con la reserva.
       `expiration_time` es un string ISO 8601 de DURACIÓN (ej. "P1D"),
       NO una fecha; enviar toISOString() provocaría un 400.
       Se calcula cuánto falta desde ahora hasta el expira_en real de la
       orden, en minutos, y se emite "PT<n>M". Así ambos vencen a la vez. */
    expiration_time: duracionHasta(orden.expira_en),
  };
}

/* ============================================================
   VALIDACIÓN DEL PAYLOAD ANTES DE LLAMAR A MERCADO PAGO
   ------------------------------------------------------------
   Atrapa en local errores que MP devolvería como 400
   `unsupported_properties` / `property_type`, sin gastar una
   petición ni dejar órdenes a medias.
   ============================================================ */
const PROHIBIDOS_ORDEN = ['notification_url', 'back_urls', 'callback_url', 'success_url', 'failure_url', 'pending_url'];
const PROHIBIDOS_ITEM = ['currency_id'];
const PROHIBIDOS_PAYER = ['name', 'first_name', 'last_name', 'phone', 'identification'];
/* Campos admitidos dentro de config.online (referencia oficial). */
const ADMITIDOS_CONFIG_ONLINE = ['success_url', 'failure_url', 'pending_url', 'auto_return'];

function validarPayloadOrden(payload) {
  const errores = [];

  if (payload?.type !== 'online') errores.push('type debe ser "online".');
  if (payload?.processing_mode !== 'manual') {
    errores.push('processing_mode debe ser "manual" para Checkout Pro.');
  }
  if (!payload?.external_reference) errores.push('external_reference es obligatorio.');

  /* expiration_time debe ser DURACIÓN ISO 8601 (P1D, PT20M), no fecha. */
  if (payload && 'expiration_time' in payload &&
      !/^P(?!$)(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+S)?)?$/.test(String(payload.expiration_time))) {
    errores.push('expiration_time debe ser duración ISO 8601 (ej. "PT20M").');
  }

  /* total_amount: string ENTERO (COP no lleva decimales). */
  if (typeof payload?.total_amount !== 'string' || !/^\d+$/.test(payload.total_amount)) {
    errores.push('total_amount debe ser string entero sin decimales (ej. "15000").');
  }

  /* payer: solo email. */
  if (!payload?.payer?.email) errores.push('payer.email es obligatorio.');
  for (const campo of PROHIBIDOS_PAYER) {
    if (payload?.payer && campo in payload.payer) {
      errores.push(`payer.${campo} no está permitido.`);
    }
  }

  /* Propiedades de nivel superior no admitidas. */
  for (const campo of PROHIBIDOS_ORDEN) {
    if (payload && campo in payload) errores.push(`${campo} no está permitido en la orden.`);
  }

  /* config.online: solo los campos de la referencia oficial. */
  if (payload && 'config' in payload) {
    const online = payload.config?.online;
    if (!online || typeof online !== 'object') {
      errores.push('config.online debe ser un objeto.');
    } else {
      for (const campo of Object.keys(online)) {
        if (!ADMITIDOS_CONFIG_ONLINE.includes(campo)) {
          errores.push(`config.online.${campo} no está permitido.`);
        }
      }
    }
  }

  /* items. */
  if (!Array.isArray(payload?.items) || payload.items.length === 0) {
    errores.push('items debe ser un array no vacío.');
  } else {
    let suma = 0;
    payload.items.forEach((it, i) => {
      if (!it?.title) errores.push(`items[${i}].title es obligatorio.`);
      if (!Number.isInteger(it?.quantity) || it.quantity < 1) {
        errores.push(`items[${i}].quantity debe ser un entero >= 1.`);
      }
      if (typeof it?.unit_price !== 'string' || !/^\d+$/.test(it.unit_price)) {
        errores.push(`items[${i}].unit_price debe ser string entero sin decimales.`);
      }
      for (const campo of PROHIBIDOS_ITEM) {
        if (it && campo in it) errores.push(`items[${i}].${campo} no está permitido.`);
      }
      suma += Number(it.unit_price) * Number(it.quantity);
    });
    if (typeof payload.total_amount === 'string') {
      const total = Number(payload.total_amount);
      if (Math.abs(total - suma) > 0.001) {
        errores.push(
          `total_amount (${total}) no coincide con la suma de ítems (${suma.toFixed(2)}).`
        );
      }
    }
  }

  if (errores.length) {
    throw new ErrorHttp(500, 'Payload inválido para Mercado Pago.', { errores });
  }
  return true;
}

/* Crea la orden en MP y devuelve { id, status, checkout_url, sandbox_url }.
   `idempotencyKey` permite REUTILIZAR la clave en reintentos de la misma
   operación (evita órdenes duplicadas). Si no se pasa, se genera una. */
async function crearOrdenMP(payload, idempotencyKeyPrevia) {
  /* Validación previa: no se llama a MP con un body inválido. */
  validarPayloadOrden(payload);

  const token = requerirCredencialesPago();
  const idempotencyKey = idempotencyKeyPrevia || require('crypto').randomUUID();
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
  /* Utilidades para pruebas y reutilización de idempotencia. */
  validarPayloadOrden,
  aMonto,
};
