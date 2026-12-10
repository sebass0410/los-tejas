/* ============================================================
   SERVICIO DE ÓRDENES
   ------------------------------------------------------------
   Concentra la lógica de negocio de la tienda para que las funciones
   de Vercel (ordenes, checkout, webhook, orden) no la dupliquen.

   - crearOrden(): valida el carrito con PRECIOS DEL SERVIDOR, reserva
     stock (TTL) y guarda la orden pendiente en Postgres.
   - confirmarPago(): se llama desde el webhook cuando MP dice que el
     pago está aprobado. Marca la orden pagada y CONSUME el stock,
     idempotentemente.
   - reintentarPago(): detecta un pago en curso por external_reference.
   ============================================================ */

'use strict';

const crypto = require('crypto');
const { consulta, transaccion, liberarReservasVencidas } = require('./db');
const { env } = require('./env');
const { resolverVariante } = require('./catalogo');
const { calcularOrden, reservarStock, consumirStock } = require('./inventario');

/* Genera un código público de orden legible: TEJ-<timestamp base36>-<4 aleatorios>. */
function nuevoCodigo() {
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `TEJ-${ts}-${rnd}`;
}

/* Crea la orden pendiente. Devuelve { orden, lineas }. */
async function crearOrden({ items, comprador }) {
  /* 1) Limpieza perezosa de reservas vencidas antes de calcular stock. */
  await liberarReservasVencidas();

  /* 2) Recalcula precios y total con el catálogo del servidor. */
  const { lineas, total } = calcularOrden(items, resolverVariante);

  /* 3) Inserta la orden y reserva stock en una sola transacción. */
  return transaccion(async (cliente) => {
    const codigo = nuevoCodigo();
    const expiraEn = `NOW() + INTERVAL '${env.RESERVA_MINUTOS} minutes'`;

    const { rows } = await cliente.query(
      `INSERT INTO ordenes (codigo, estado, total, moneda, comprador, expira_en)
       VALUES ($1, 'pendiente', $2, $3, $4::jsonb, ${expiraEn})
       RETURNING id, codigo, estado, total, moneda, comprador, expira_en, creado_en`,
      [codigo, total, 'COP', JSON.stringify(comprador)]
    );
    const orden = rows[0];

    for (const l of lineas) {
      await cliente.query(
        `INSERT INTO orden_items
           (orden_id, producto_id, variante_id, nombre, talle, cantidad, precio_unitario)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          orden.id,
          l.producto_id,
          l.variante_id,
          l.nombre,
          l.talle,
          l.cantidad,
          l.precio_unitario,
        ]
      );
    }

    /* Reserva stock (lanza 409 si no hay disponible y no es preventa). */
    await reservarStock(cliente, lineas, resolverVariante);

    return { orden, lineas };
  });
}

/* Trae la orden con sus ítems. */
async function obtenerOrdenPorCodigo(codigo) {
  const { rows } = await consulta(
    `SELECT id, codigo, estado, total, moneda, comprador, preference_id,
            payment_id, expira_en, creado_en, actualizado_en
       FROM ordenes
      WHERE codigo = $1`,
    [codigo]
  );
  if (rows.length === 0) return null;
  const orden = rows[0];
  const { rows: items } = await consulta(
    `SELECT producto_id, variante_id, nombre, talle, cantidad, precio_unitario
       FROM orden_items WHERE orden_id = $1 ORDER BY id`,
    [orden.id]
  );
  return { ...orden, items };
}

/* Guarda el preference_id y la URL de pago de una orden. */
async function guardarPreferencia(ordenId, preferenceId) {
  await consulta(
    `UPDATE ordenes SET preference_id = $2 WHERE id = $1`,
    [ordenId, preferenceId]
  );
}

/* Confirma el pago de una orden: idempotente.
   - Si el payment_id ya fue procesado, no hace nada.
   - Marca la orden 'pagada', consume stock y registra el pago.
   Devuelve { yaProcesado: boolean, ordenId } . */
async function confirmarPago({ paymentId, ordenCodigo, monto, estado, payload }) {
  return transaccion(async (cliente) => {
    /* 1) Idempotencia: ¿ya vimos este pago? (bloqueo por payment_id). */
    const ya = await cliente.query(
      `SELECT payment_id FROM pagos WHERE payment_id = $1 FOR UPDATE`,
      [paymentId]
    );
    if (ya.rows.length > 0) {
      return { yaProcesado: true, ordenId: ya.rows[0].orden_id };
    }

    /* 2) Buscar y bloquear la orden. */
    const o = await cliente.query(
      `SELECT id, estado, total FROM ordenes
        WHERE codigo = $1
        FOR UPDATE`,
      [ordenCodigo]
    );
    if (o.rows.length === 0) {
      throw new Error(`Orden no encontrada: ${ordenCodigo}`);
    }
    const orden = o.rows[0];

    /* 3) Registrar el pago siempre (aunque la orden ya estuviera pagada). */
    await cliente.query(
      `INSERT INTO pagos (payment_id, orden_id, estado, monto, moneda, payload)
       VALUES ($1, $2, $3, $4, 'COP', $5::jsonb)`,
      [paymentId, orden.id, estado, Math.round(monto || 0), JSON.stringify(payload || {})]
    );

    /* 4) Si ya estaba pagada (doble orden), solo asociamos el pago. */
    if (orden.estado === 'pagada') {
      return { yaProcesado: true, ordenId: orden.id };
    }

    /* 5) Validar el monto: lo cobrado debe coincidir con el total. */
    if (Math.round(monto) !== Number(orden.total)) {
      await cliente.query(
        `UPDATE pagos SET estado = 'monto_discrepante' WHERE payment_id = $1`,
        [paymentId]
      );
      throw new Error(`Monto del pago no coincide con la orden ${ordenCodigo}`);
    }

    /* 6) Consumir stock de cada ítem (vacía la reserva). */
    const { rows: items } = await cliente.query(
      `SELECT variante_id, cantidad FROM orden_items WHERE orden_id = $1`,
      [orden.id]
    );
    const lineas = items.map((i) => ({
      variante_id: i.variante_id,
      nombre: '',
      talle: null,
      cantidad: Number(i.cantidad),
    }));
    await consumirStock(cliente, lineas);

    /* 7) Marcar la orden como pagada. */
    await cliente.query(
      `UPDATE ordenes SET estado = 'pagada', payment_id = $2 WHERE id = $1`,
      [orden.id, paymentId]
    );

    return { yaProcesado: false, ordenId: orden.id, ordenCodigo };
  });
}

module.exports = {
  crearOrden,
  obtenerOrdenPorCodigo,
  guardarPreferencia,
  confirmarPago,
  nuevoCodigo,
};
