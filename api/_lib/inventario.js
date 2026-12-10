/* ============================================================
   INVENTARIO Y RESERVAS DE STOCK
   ------------------------------------------------------------
   Propósito: nunca vender dos veces la última unidad.

   Estrategia:
   1) Al crear una orden se abre una TRANSACCIÓN:
      - se bloquean las filas con SELECT ... FOR UPDATE,
      - se verifica vendible = stock_total - stock_reservado,
      - se incrementa stock_reservado (reserva temporal, TTL 15 min).
   2) Si el pago se confirma (webhook), en otra transacción:
      - se descuenta stock_total Y stock_reservado (la venta se consuma).
   3) Si la reserva expira sin pago, `liberarReservasVencidas` devuelve
      el stock_reservado a cero y marca la orden como 'expirada'.

   Si el producto está en PREVENTA, se permite reservar aunque no haya
   stock físico; igualmente se descuenta `stock_total` al confirmarse el
   pago (puede quedar negativo, lo cual es correcto para preventa: se
   produce después).
   ============================================================ */

'use strict';

const { ErrorHttp } = require('./env');

/* Recalcula, con los precios del SERVIDOR, el detalle y total de una
   orden. Lanza 400 si algún producto/variante no existe o no está activo.
   Devuelve { lineas: [{variante_id, producto_id, nombre, talle, cantidad,
   precio_unitario}], total }. */
function calcularOrden(items, productoDe) {
  const lineas = [];
  let total = 0;

  for (const it of items) {
    const { producto, variante } = productoDe(it.varianteId);
    if (!producto || !variante) {
      throw new ErrorHttp(400, `Producto o variante no disponible: ${it.varianteId}.`);
    }
    if (producto.activo === false) {
      throw new ErrorHttp(400, `El producto "${producto.nombre}" no está a la venta.`);
    }
    const precio = Number(producto.precio);
    if (!Number.isInteger(precio) || precio < 0) {
      throw new ErrorHttp(500, `Precio inválido en el catálogo para ${producto.id}.`);
    }
    total += precio * it.cantidad;
    lineas.push({
      producto_id: producto.id,
      variante_id: variante.id,
      nombre: producto.nombre,
      talle: variante.talle,
      cantidad: it.cantidad,
      precio_unitario: precio,
    });
  }

  if (lineas.length === 0) throw new ErrorHttp(400, 'El carrito está vacío.');
  return { lineas, total };
}

/* Reserva stock dentro de una transacción ya abierta.
   `cliente` es el cliente pg de la transacción.
   `lineas` = salida de calcularOrden().
   `infoProducto(varianteId)` devuelve { producto } para saber si es preventa. */
async function reservarStock(cliente, lineas, infoProducto) {
  /* Ordenar por variante_id para un orden de bloqueo consistente y
     evitar interbloqueos (deadlocks) entre peticiones concurrentes. */
  const ordenadas = [...lineas].sort((a, b) => a.variante_id.localeCompare(b.variante_id));

  for (const linea of ordenadas) {
    const { rows } = await cliente.query(
      `SELECT stock_total, stock_reservado
         FROM variantes
        WHERE id = $1
        FOR UPDATE`,
      [linea.variante_id]
    );
    if (rows.length === 0) {
      throw new ErrorHttp(400, `La variante ${linea.variante_id} no existe.`);
    }
    const { stock_total, stock_reservado } = rows[0];
    const vendible = Number(stock_total) - Number(stock_reservado);
    const { producto } = infoProducto(linea.variante_id);
    /* Preventa: se permite reservar aunque no haya stock físico, pero el
       inventario sigue reservando unidades (se produce después). */
    const enPreventa = Boolean(producto && producto.preventa);

    /* Validación de stock (misma para preventa y normal): no se puede
       reservar más de lo que existe físicamente. El CHECK de la base
       (stock_reservado <= stock_total) respalda esta regla; aquí se
       convierte en un 409 claro en lugar de un error de constraint. */
    if (vendible < linea.cantidad) {
      throw new ErrorHttp(
        409,
        `Sin stock suficiente para ${linea.nombre}${linea.talle ? ` (talle ${linea.talle})` : ''}. ` +
        `Disponible: ${Math.max(0, vendible)}.` +
        (enPreventa ? ' Ese talle está agotado en preventa.' : '')
      );
    }

    await cliente.query(
      `UPDATE variantes
          SET stock_reservado = stock_reservado + $2
        WHERE id = $1`,
      [linea.variante_id, linea.cantidad]
    );
  }
}

/* Consume la reserva al confirmar el pago: la venta pasa de "reservada"
   a "vendida" definitivamente. Es idempotente si se llama una sola vez
   por orden (el webhook garantiza eso con la tabla pagos). */
async function consumirStock(cliente, lineas) {
  const ordenadas = [...lineas].sort((a, b) => a.variante_id.localeCompare(b.variante_id));
  for (const linea of ordenadas) {
    await cliente.query(
      `UPDATE variantes
          SET stock_total = stock_total - $2,
              stock_reservado = GREATEST(0, stock_reservado - $2)
        WHERE id = $1`,
      [linea.variante_id, linea.cantidad]
    );
  }
}

/* Devuelve la reserva de una orden (pago rechazado o cancelación). */
async function liberarReserva(cliente, lineas) {
  const ordenadas = [...lineas].sort((a, b) => a.variante_id.localeCompare(b.variante_id));
  for (const linea of ordenadas) {
    await cliente.query(
      `UPDATE variantes
          SET stock_reservado = GREATEST(0, stock_reservado - $2)
        WHERE id = $1`,
      [linea.variante_id, linea.cantidad]
    );
  }
}

module.exports = { calcularOrden, reservarStock, consumirStock, liberarReserva };
