/* ============================================================
   db/seed.js — Carga el catálogo del servidor en la base
   Uso:  npm run db:seed
   ------------------------------------------------------------
   IMPORTANTE: NO sobrescribe stock ya vendido.
   - Producto que no existe → se crea.
   - Variante que no existe → se crea con su stock inicial.
   - Variante que YA existe → se actualiza nombre/precio/imagen/etc.
     pero se respeta su stock_total (lo que el catálogo diga solo se
     usa como valor inicial). Así nunca se "reinicia" el inventario.
   ============================================================ */

'use strict';

require('dotenv').config({ path: '.env', quiet: true });

const { Client } = require('pg');
const { PRODUCTOS } = require('../api/_lib/catalogo');

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('✗ Falta DATABASE_URL. Copia .env.example a .env y complétalo.');
    process.exit(1);
  }
  const ssl = process.env.PGSSL === 'false' ? false : { rejectUnauthorized: false };
  const cliente = new Client({ connectionString: url, ssl });
  await cliente.connect();

  try {
    for (const p of PRODUCTOS) {
      await cliente.query(
        `INSERT INTO productos (id, nombre, precio, moneda, imagen, preventa, activo)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE SET
           nombre = EXCLUDED.nombre,
           precio = EXCLUDED.precio,
           moneda = EXCLUDED.moneda,
           imagen = EXCLUDED.imagen,
           preventa = EXCLUDED.preventa,
           activo = EXCLUDED.activo`,
        [p.id, p.nombre, p.precio, p.moneda, p.imagen, p.preventa, p.activo]
      );

      for (const v of p.variantes) {
        await cliente.query(
          `INSERT INTO variantes (id, producto_id, talle, stock_total, stock_reservado)
           VALUES ($1, $2, $3, $4, 0)
           ON CONFLICT (id) DO NOTHING`,
          [v.id, p.id, v.talle, v.stock]
        );
      }
    }
    console.log('✓ Catálogo sincronizado. El stock existente NO fue sobrescrito.');
  } finally {
    await cliente.end();
  }
}

main().catch((err) => {
  console.error('✗ Error en el seed:', err.message);
  process.exit(1);
});
