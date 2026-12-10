/* ============================================================
   db/migrate.js — Ejecuta db/schema.sql contra DATABASE_URL
   Uso:  npm run db:migrate
   ============================================================ */

'use strict';

require('dotenv').config({ path: '.env', quiet: true });

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('✗ Falta DATABASE_URL. Copia .env.example a .env y complétalo.');
    process.exit(1);
  }
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const ssl = process.env.PGSSL === 'false' ? false : { rejectUnauthorized: false };
  const cliente = new Client({ connectionString: url, ssl });

  await cliente.connect();
  try {
    console.log('→ Aplicando db/schema.sql ...');
    await cliente.query(sql);
    console.log('✓ Esquema creado/actualizado.');
  } finally {
    await cliente.end();
  }
}

main().catch((err) => {
  console.error('✗ Error en la migración:', err.message);
  process.exit(1);
});
