/* ============================================================
   ACCESO A LA BASE DE DATOS (PostgreSQL)
   ------------------------------------------------------------
   Usa `pg` con un pool compartido. En entornos serverless cada
   instancia reutiliza el pool entre invocaciones "calientes".

   - `consulta(sql, params)`        → query simple
   - `transaccion(async (cli) => {})` → BEGIN/COMMIT/ROLLBACK con
     un cliente dedicado, para bloquear filas (FOR UPDATE) y evitar
     que dos compradores se lleven la última unidad.
   ============================================================ */

'use strict';

const { Pool } = require('pg');
const { env, requerirBaseDeDatos } = require('./env');

let pool = null;

function obtenerPool() {
  if (pool) return pool;
  const connectionString = requerirBaseDeDatos();
  /* SSL obligatorio en Supabase/Neon; se puede desactivar con
     PGSSL=false para un Postgres local. */
  const ssl =
    process.env.PGSSL === 'false' ? false : { rejectUnauthorized: false };
  pool = new Pool({
    connectionString,
    ssl,
    max: Number(process.env.PGPOOL_MAX || 5),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });
  /* No dejar que un error del pool tumbe la función serverless. */
  pool.on('error', (err) => {
    console.error('[db] error inesperado en el pool:', err.message);
  });
  return pool;
}

async function consulta(sql, params = []) {
  const p = obtenerPool();
  const res = await p.query(sql, params);
  return res;
}

async function transaccion(fn) {
  const p = obtenerPool();
  const cliente = await p.connect();
  try {
    await cliente.query('BEGIN');
    const resultado = await fn(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (err) {
    try {
      await cliente.query('ROLLBACK');
    } catch (_) {
      /* ignorar: si el ROLLBACK falla, la conexión ya está rota */
    }
    throw err;
  } finally {
    cliente.release();
  }
}

/* Limpieza perezosa de reservas vencidas: marca 'expirada' las órdenes
   pendientes cuyo TTL pasó y libera su stock. Se ejecuta antes de
   calcular disponibilidad; no necesita cron externo. */
async function liberarReservasVencidas(cliente = null) {
  const ejecutar = cliente
    ? (sql) => cliente.query(sql)
    : (sql) => consulta(sql);

  /* 1) Liberar el stock reservado de las órdenes vencidas. */
  await ejecutar(`
    WITH vencidas AS (
      SELECT id FROM ordenes
      WHERE estado = 'pendiente' AND expira_en < NOW()
      FOR UPDATE SKIP LOCKED
    ), items AS (
      SELECT oi.variante_id, SUM(oi.cantidad) AS cant
      FROM orden_items oi
      JOIN vencidas v ON v.id = oi.orden_id
      GROUP BY oi.variante_id
    )
    UPDATE variantes va
    SET stock_reservado = GREATEST(0, va.stock_reservado - items.cant)
    FROM items
    WHERE va.id = items.variante_id
  `);

  /* 2) Marcar las órdenes como expiradas. */
  await ejecutar(`
    UPDATE ordenes
    SET estado = 'expirada'
    WHERE estado = 'pendiente' AND expira_en < NOW()
  `);

  /* 3) RECONCILIACIÓN: `stock_reservado` nunca debe superar a lo que suman
     las órdenes 'pendiente' VIVAS. Un pago tardío deja reservas huérfanas
     (la orden ya no está 'pendiente', así que el paso 1 no la ve). Se
     reajusta al valor correcto en una sentencia idempotente y barata. */
  await ejecutar(`
    WITH vivas AS (
      SELECT oi.variante_id, SUM(oi.cantidad)::int AS reservado
        FROM orden_items oi
        JOIN ordenes o ON o.id = oi.orden_id
       WHERE o.estado = 'pendiente' AND o.expira_en > NOW()
       GROUP BY oi.variante_id
    )
    UPDATE variantes va
       SET stock_reservado = COALESCE(
             (SELECT reservado FROM vivas WHERE variante_id = va.id), 0
           )
     WHERE va.stock_reservado <> COALESCE(
             (SELECT reservado FROM vivas WHERE variante_id = va.id), 0
           )
  `);
}

module.exports = {
  obtenerPool,
  consulta,
  transaccion,
  liberarReservasVencidas,
  /* Reexporta el modo para que las funciones sepan si están en prueba. */
  esProduccion: env.esProduccion,
};
