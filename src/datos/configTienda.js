/* ============================================================
   CONFIGURACIÓN DEL PEDIDO POR WHATSAPP — solo navegador
   ------------------------------------------------------------
   Primera versión comercial de la tienda: el cliente arma el
   carrito y envía el pedido por WhatsApp. NO hay pasarela de pago
   en este flujo, NO se descuenta stock y NO se marca nada como
   pagado: el pedido queda "por confirmar".

   Todo se genera en el navegador (sin funciones de servidor), así
   funciona tal cual en Netlify Free.

   - NÚMERO DE PEDIDOS: se lee de REACT_APP_WHATSAPP_PEDIDOS. CRA lo
     incrusta al compilar, así que para cambiarlo basta editar la
     variable de entorno y volver a publicar. El valor de abajo es
     solo un respaldo por si la variable falta.
   - El mensaje lleva únicamente lo necesario para atender el pedido.
     Los datos personales (nombre, cédula, dirección, teléfono) los
     escribe el cliente DENTRO del chat; nunca viajan en la URL.
   ============================================================ */

import { formatearPrecio } from './catalogo';

/* WhatsApp de PEDIDOS (WhatsApp Business de la banda).
   ✏️ Para cambiar el número: REACT_APP_WHATSAPP_PEDIDOS=57XXXXXXXXXX
   en .env.local (desarrollo) o en Netlify → Site settings → Env vars. */
const NUMERO_POR_DEFECTO = '573107519681';

/* Se dejan SOLO dígitos: wa.me rechaza "+", espacios y guiones. */
export const WHATSAPP_PEDIDOS = String(
  process.env.REACT_APP_WHATSAPP_PEDIDOS || NUMERO_POR_DEFECTO
).replace(/\D/g, '');

/* Nombre visible de la tienda en el encabezado del mensaje. */
export const NEGOCIO = 'Los Tejas Punk';

/* ===== TIPO DE ENTREGA =====
   Solo se envía el TIPO de envío, nunca la dirección. El mensaje de
   cada tipo evoca la solicitud de información de envío (barrio,
   municipio, oficina, etc.) sin exponer datos personales en la URL. */
export const OPCIONES_ENTREGA = [
  {
    id: 'local',
    etiqueta: 'Armenia / Quindío',
    mensaje: 'Entrega en Armenia o el Quindío (coordino barrio y dirección en el chat)',
  },
  {
    id: 'recoger',
    etiqueta: 'Recoger en mano',
    mensaje: 'Quiero recogerlo en mano (digo lugar y día en el chat)',
  },
  {
    id: 'nacional',
    etiqueta: 'Envío nacional',
    mensaje: 'Envío a otra ciudad (digo ciudad, dirección y transportadora en el chat)',
  },
];

const ENTREGA_POR_DEFECTO = OPCIONES_ENTREGA[0].id;

/* ===== PREFERENCIAS DEL PEDIDO (localStorage) =====
   Se recuerda ÚNICAMENTE el tipo de entrega para no preguntarlo de
   nuevo. Ningún dato personal se guarda ni se pone en la URL. */
const CLAVE_PREFERENCIAS = 'tejas-preferencias-pedido';

export function leerPreferenciasPedido() {
  try {
    const crudo = localStorage.getItem(CLAVE_PREFERENCIAS);
    const datos = crudo ? JSON.parse(crudo) : null;
    const entrega = OPCIONES_ENTREGA.some((o) => o.id === datos?.entrega)
      ? datos.entrega
      : ENTREGA_POR_DEFECTO;
    return { entrega };
  } catch (e) {
    return { entrega: ENTREGA_POR_DEFECTO };
  }
}

export function guardarPreferenciasPedido(preferencias) {
  try {
    localStorage.setItem(
      CLAVE_PREFERENCIAS,
      JSON.stringify({ entrega: preferencias?.entrega || ENTREGA_POR_DEFECTO })
    );
  } catch (e) {
    /* Si el navegador bloquea localStorage, el pedido funciona igual. */
  }
}

/* Texto corto de la variante elegida: "Talla M · Color Negro". */
export function describirVariante(item) {
  const partes = [];
  if (item?.talle) partes.push(`Talla ${item.talle}`);
  if (item?.color) partes.push(`Color ${item.color}`);
  return partes.join(' · ');
}

/* ===== MENSAJE DEL PEDIDO =====
   Organizado para leerse rápido en el chat:
   - numeración de productos con variante, cantidad y precio unitario
   - total por línea y subtotal en COP
   - tipo de entrega
   - aviso claro de que el pedido NO está confirmado ni pagado */
export function construirMensajePedido(carrito = [], preferencias = {}) {
  const lineas = [];
  const subtotal = carrito.reduce(
    (acc, item) => acc + Number(item.precio || 0) * Number(item.cantidad || 0),
    0
  );
  const unidades = carrito.reduce((acc, item) => acc + Number(item.cantidad || 0), 0);

  lineas.push(`¡Hola ${NEGOCIO}! 🎸 Quiero hacer este pedido:`);
  lineas.push('');

  carrito.forEach((item, i) => {
    const variante = describirVariante(item);
    const cantidad = Number(item.cantidad) || 0;
    const unitario = formatearPrecio(item.precio);
    const totalLinea = formatearPrecio(Number(item.precio || 0) * cantidad);

    lineas.push(`${i + 1}. ${item.nombre}`);
    if (variante) lineas.push(`   ${variante}`);
    lineas.push(`   Cantidad: ${cantidad} × ${unitario} = ${totalLinea}`);
  });

  lineas.push('');
  lineas.push(`Subtotal (${unidades} ${unidades === 1 ? 'unidad' : 'unidades'}): ${formatearPrecio(subtotal)}`);

  const entrega =
    OPCIONES_ENTREGA.find((o) => o.id === preferencias?.entrega) ||
    OPCIONES_ENTREGA[0];
  lineas.push(`Entrega: ${entrega.mensaje}`);

  lineas.push('');
  lineas.push(
    'Pedido sujeto a confirmación de disponibilidad, envío y forma de pago.'
  );
  lineas.push('Este mensaje NO confirma el pedido ni registra un pago. ✅');

  return lineas.join('\n');
}

/* ===== ENLACE OFICIAL DE WHATSAPP =====
   wa.me/<número>?text=<mensaje codificado>. encodeURIComponent escapa
   saltos de línea, acentos, símbolos y $ para que el navegador no
   rompa la URL. */
export function construirEnlaceWhatsApp(carrito = [], preferencias = {}) {
  const mensaje = construirMensajePedido(carrito, preferencias);
  return `https://wa.me/${WHATSAPP_PEDIDOS}?text=${encodeURIComponent(mensaje)}`;
}
