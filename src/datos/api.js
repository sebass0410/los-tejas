/* ============================================================
   API DEL FRONTEND — llamadas al backend (/api/*)
   ------------------------------------------------------------
   El navegador NUNCA decide precios: solo manda qué variante y
   cuánta cantidad. El servidor recalcula el total y reserva stock.
   ============================================================ */

/* Único helper para todas las llamadas. Lanza un Error con mensaje
   legible cuando el backend responde con error. */
async function pedir(ruta, { metodo = 'GET', cuerpo } = {}) {
  const res = await fetch(ruta, {
    method: metodo,
    headers: cuerpo ? { 'Content-Type': 'application/json' } : undefined,
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });

  let datos = null;
  try {
    datos = await res.json();
  } catch (_) {
    datos = null;
  }

  if (!res.ok) {
    const error = new Error(datos?.error || 'No se pudo completar la operación.');
    error.status = res.status;
    error.detalle = datos?.detalle;
    throw error;
  }
  return datos;
}

/* Estado del backend: si el pago en línea está habilitado y en qué modo
   ('test' o 'production'). Sirve para mostrar el candado de pruebas. */
export async function obtenerEstadoTienda() {
  try {
    return await pedir('/api/estado');
  } catch (_) {
    return { ok: false, pago_habilitado: false, modo: 'test' };
  }
}

/* Convierte el carrito al formato que espera el servidor
   ([{ varianteId, cantidad }]). No envía precios. */
export function carritoAPedido(carrito) {
  const porVariante = new Map();
  for (const item of carrito) {
    const varianteId =
      item.varianteId || `${item.id}-${item.talle || 'u'}`;
    porVariante.set(
      varianteId,
      (porVariante.get(varianteId) || 0) + item.cantidad
    );
  }
  return [...porVariante.entries()].map(([varianteId, cantidad]) => ({
    varianteId,
    cantidad,
  }));
}

/* Crea la orden pendiente (reserva el stock). */
export async function crearOrden(comprador, carrito) {
  return pedir('/api/ordenes', {
    metodo: 'POST',
    cuerpo: { comprador, items: carritoAPedido(carrito) },
  });
}

/* Inicia el pago: devuelve la URL de Checkout Pro. */
export async function iniciarCheckout(ordenCodigo) {
  return pedir('/api/checkout', {
    metodo: 'POST',
    cuerpo: { ordenCodigo },
  });
}

/* Consulta el estado real de una orden. */
export async function consultarOrden(ordenCodigo) {
  return pedir(`/api/orden?codigo=${encodeURIComponent(ordenCodigo)}`);
}
