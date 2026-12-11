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
const { env, ErrorHttp } = require('./env');
const { resolverVariante } = require('./catalogo');
const { calcularOrden, reservarStock, consumirStock } = require('./inventario');
const { ESTADOS_ACREDITADOS } = require('./mercadopago');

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

/* ============================================================
   CONFIRMAR PAGO — todo en UNA transacción, idempotente
   ------------------------------------------------------------
   Reglas:
   1) El pago debe estar ACREDITADO (status 'processed'/'paid' Y
      status_detail 'accredited'). Un 'pending' o 'rejected' nunca
      marca la orden como pagada.
   2) El MONTO pagado debe coincidir con `ordenes.total` (guardado en
      Neon). Se recibe como argumento ya extraído del pago real
      (total_paid_amount o sum(transactions.payments[].paid_amount));
      nunca se usa `total_amount`.
   3) La `external_reference` debe corresponder a la orden exacta.
   4) Idempotencia: el mismo payment_id no procesa dos veces (registro
      en `pagos`, PK) y la orden 'pagada' no vuelve a descontar stock.
   5) TODO dentro de un único BEGIN/COMMIT: si algo falla no queda ni
      orden pagada con stock sin descontar, ni stock descontado sin
      orden pagada (atomicidad).
   6) Pago que llega DESPUÉS de la expiración: el stock ya fue liberado,
      así que no se puede consumir la reserva. La orden se marca
      'pagada_acreditada_sin_stock' para revisión manual (reembolso o
      entrega). Nunca se descuenta stock que no se reservó.
   ============================================================ */
async function confirmarPago({
  paymentId,
  ordenCodigo,
  montoPagado,
  acreditado,
  statusDetail,
  payload,
}) {
  return transaccion(async (cliente) => {
    /* 1) Idempotencia: ¿ya vimos este pago? (bloqueo por payment_id). */
    const ya = await cliente.query(
      `SELECT orden_id FROM pagos WHERE payment_id = $1 FOR UPDATE`,
      [paymentId]
    );
    if (ya.rows.length > 0) {
      return { yaProcesado: true, ordenId: ya.rows[0].orden_id, motivo: 'pago ya registrado' };
    }

    /* 2) Buscar y bloquear la orden por su código público. */
    const o = await cliente.query(
      `SELECT id, codigo, estado, total, expira_en
         FROM ordenes
        WHERE codigo = $1
        FOR UPDATE`,
      [ordenCodigo]
    );
    if (o.rows.length === 0) {
      throw new ErrorHttp(404, `Orden no encontrada: ${ordenCodigo}`);
    }
    const orden = o.rows[0];
    const totalOrden = Number(orden.total);

    /* 3) Validar el estado real del pago. */
    const acreditadoFinal =
      acreditado !== undefined
        ? Boolean(acreditado)
        : ESTADOS_ACREDITADOS.has(String(payload?.status || '').toLowerCase()) &&
          String(payload?.status_detail || '').toLowerCase() === 'accredited';

    /* 4) Registrar el pago SIEMPRE (auditoría + idempotencia futura). */
    const estadoRegistro = acreditadoFinal ? 'acreditado' : String(statusDetail || 'no_acreditado');
    await cliente.query(
      `INSERT INTO pagos (payment_id, orden_id, estado, monto, moneda, payload)
       VALUES ($1, $2, $3, $4, 'COP', $5::jsonb)`,
      [
        paymentId,
        orden.id,
        estadoRegistro,
        Math.round(Number(montoPagado) || 0),
        JSON.stringify(payload || {}),
      ]
    );

    /* 5) Si NO está acreditado: solo se registra, sin tocar stock/orden. */
    if (!acreditadoFinal) {
      return {
        confirmada: false,
        ordenId: orden.id,
        ordenCodigo,
        estado: estadoRegistro,
        motivo: 'pago no acreditado',
      };
    }

    /* 6) Validar MONTO: debe coincidir con el total guardado en Neon.
          Se tolera únicamente 0 pesos de diferencia (COP sin centavos). */
    const monto = Math.round(Number(montoPagado));
    if (!Number.isFinite(monto) || monto !== totalOrden) {
      await cliente.query(
        `UPDATE pagos SET estado = 'monto_discrepante' WHERE payment_id = $1`,
        [paymentId]
      );
      return {
        confirmada: false,
        ordenId: orden.id,
        ordenCodigo,
        motivo: 'monto_discrepante',
        monto_pagado: monto,
        monto_orden: totalOrden,
      };
    }

    /* 7) Si la orden YA estaba pagada, no se descuenta otra vez. */
    if (orden.estado === 'pagada') {
      await cliente.query(
        `UPDATE pagos SET estado = 'duplicado_orden_pagada' WHERE payment_id = $1`,
        [paymentId]
      );
      return { confirmada: true, yaProcesado: true, ordenId: orden.id, ordenCodigo, motivo: 'orden ya pagada' };
    }

    /* 8) ¿La orden expiró? El stock se liberó: no se puede consumir. */
    const expirada = new Date(orden.expira_en).getTime() < Date.now();
    const estadoFinal = expirada ? 'pagada_acreditada_sin_stock' : 'pagada';

    /* 8b) Pago tardío: se registra la INCIDENCIA en la misma transacción.
       Queda trazabilidad sin tocar inventario ni falsear el estado. */
    if (expirada) {
      const minutosTarde = Math.round(
        (Date.now() - new Date(orden.expira_en).getTime()) / 60000
      );
      await cliente.query(
        `INSERT INTO incidencias (orden_id, orden_codigo, tipo, descripcion, estado)
         SELECT $1, $2, 'pago_tardio', $3, 'abierta'
          WHERE NOT EXISTS (
            SELECT 1 FROM incidencias
             WHERE orden_codigo = $2 AND tipo = 'pago_tardio'
          )`,
        [
          orden.id,
          ordenCodigo,
          `Pago acreditado ${minutosTarde} min despues de expirar la reserva ` +
            `(payment_id: ${paymentId}). El stock ya se habia liberado: no se ` +
            `descuenta inventario y el pedido queda para revision manual ` +
            `(entrega desde stock real o reembolso).`,
        ]
      );
    }

    if (!expirada) {
      /* 9) Consumir la reserva de stock (misma transacción). */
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
    } else {
      /* 9b) PAGO TARDÍO: la reserva de esta orden quedó HUÉRFANA. La
         limpieza de vencidas solo actúa sobre órdenes 'pendiente', y esta
         ya no lo está, así que su stock_reservado nunca se liberaba.
         Hay que devolverlo explícitamente, sin tocar stock_total. */
      const { rows: items } = await cliente.query(
        `SELECT variante_id, cantidad FROM orden_items WHERE orden_id = $1`,
        [orden.id]
      );
      for (const i of items) {
        await cliente.query(
          `UPDATE variantes
              SET stock_reservado = GREATEST(0, stock_reservado - $2)
            WHERE id = $1`,
          [i.variante_id, Number(i.cantidad)]
        );
      }
    }

    /* 10) Marcar la orden en el MISMO COMMIT (atómico). */
    await cliente.query(
      `UPDATE ordenes SET estado = $2, payment_id = $3 WHERE id = $1`,
      [orden.id, estadoFinal, paymentId]
    );

    return {
      confirmada: true,
      ordenId: orden.id,
      ordenCodigo,
      estado: estadoFinal,
      stock_consumido: !expirada,
    };
  });
}

module.exports = {
  crearOrden,
  obtenerOrdenPorCodigo,
  guardarPreferencia,
  confirmarPago,
  nuevoCodigo,
  ESTADOS_ACREDITADOS,
};
