-- ============================================================
-- LOS TEJAS PUNK — Esquema PostgreSQL de la tienda
-- ------------------------------------------------------------
-- Ejecutar UNA vez en la base (Supabase / Neon / Postgres local):
--     psql "$DATABASE_URL" -f db/schema.sql
-- o bien, con el script:  npm run db:migrate
--
-- Diseño:
--  - El inventario REAL se lleva por VARIANTE (talle), no por producto.
--  - `stock_total` es lo físicamente disponible; `stock_reservado` es lo
--    apartado por órdenes pendientes. Lo vendible = total - reservado.
--  - Las reservas tienen TTL: al expirar, la orden pasa a 'expirada' y
--    el stock vuelve a estar disponible.
--  - La tabla `pagos` usa el payment_id de Mercado Pago como CLAVE
--    PRIMARIA: eso da idempotencia (un webhook repetido no se procesa
--    dos veces).
-- ============================================================

BEGIN;

-- ===== Productos (catálogo canónico) =====
CREATE TABLE IF NOT EXISTS productos (
  id         TEXT PRIMARY KEY,
  nombre     TEXT NOT NULL,
  precio     INTEGER NOT NULL CHECK (precio >= 0),  -- COP, entero, sin decimales
  moneda     TEXT NOT NULL DEFAULT 'COP',
  imagen     TEXT NOT NULL,
  preventa   BOOLEAN NOT NULL DEFAULT FALSE,
  activo     BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ===== Variantes (talle concreto de un producto) =====
CREATE TABLE IF NOT EXISTS variantes (
  id              TEXT PRIMARY KEY,          -- ej. p1-S, p7-u
  producto_id     TEXT NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  talle           TEXT,                      -- NULL = variante única (pin)
  stock_total     INTEGER NOT NULL DEFAULT 0 CHECK (stock_total >= 0),
  stock_reservado INTEGER NOT NULL DEFAULT 0 CHECK (stock_reservado >= 0),
  -- Nunca reservar más de lo que hay físicamente.
  CONSTRAINT stock_no_sobre_reservado CHECK (stock_reservado <= stock_total)
);
CREATE INDEX IF NOT EXISTS idx_variantes_producto ON variantes(producto_id);

-- ===== Órdenes de compra =====
CREATE TABLE IF NOT EXISTS ordenes (
  id            BIGSERIAL PRIMARY KEY,
  -- Código público que ve el cliente e idempotency key de la preferencia.
  codigo        TEXT NOT NULL UNIQUE,
  estado        TEXT NOT NULL DEFAULT 'pendiente'
                CHECK (estado IN (
                  'pendiente', 'pagada', 'expirada', 'cancelada',
                  'pagada_acreditada_sin_stock'
                )),
  total         INTEGER NOT NULL CHECK (total >= 0),
  moneda        TEXT NOT NULL DEFAULT 'COP',
  comprador     JSONB NOT NULL DEFAULT '{}'::jsonb, -- nombre, correo, teléfono, dirección
  preference_id TEXT,                         -- id de preferencia en Mercado Pago
  payment_id    TEXT,                         -- último pago asociado (si existe)
  expira_en     TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '20 minutes'),
  creado_en     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ordenes_estado ON ordenes(estado);
CREATE INDEX IF NOT EXISTS idx_ordenes_preference ON ordenes(preference_id);

-- ===== Ítems de cada orden (precio congelado al momento de comprar) =====
CREATE TABLE IF NOT EXISTS orden_items (
  id              BIGSERIAL PRIMARY KEY,
  orden_id        BIGINT NOT NULL REFERENCES ordenes(id) ON DELETE CASCADE,
  producto_id     TEXT NOT NULL,
  variante_id     TEXT NOT NULL REFERENCES variantes(id),
  nombre          TEXT NOT NULL,
  talle           TEXT,
  cantidad        INTEGER NOT NULL CHECK (cantidad > 0),
  precio_unitario INTEGER NOT NULL CHECK (precio_unitario >= 0)
);
CREATE INDEX IF NOT EXISTS idx_items_orden ON orden_items(orden_id);

-- ===== Incidencias (trazabilidad de casos que requieren revisión) =====
-- Registra pedidos acreditados tras expirar la reserva, montos
-- discrepantes, etc. Permite cerrar el caso SIN tocar el inventario ni
-- falsear el estado del pedido.
CREATE TABLE IF NOT EXISTS incidencias (
  id          BIGSERIAL PRIMARY KEY,
  orden_id    BIGINT REFERENCES ordenes(id) ON DELETE SET NULL,
  orden_codigo TEXT NOT NULL,
  tipo        TEXT NOT NULL,           -- 'pago_tardio' | 'monto_discrepante' | ...
  descripcion TEXT NOT NULL,
  estado      TEXT NOT NULL DEFAULT 'abierta'
              CHECK (estado IN ('abierta', 'cerrada')),
  resolucion  TEXT,
  creado_en   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cerrado_en  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_incidencias_estado ON incidencias(estado);
CREATE INDEX IF NOT EXISTS idx_incidencias_orden ON incidencias(orden_codigo);
CREATE TABLE IF NOT EXISTS pagos (
  payment_id  TEXT PRIMARY KEY,
  orden_id    BIGINT REFERENCES ordenes(id) ON DELETE SET NULL,
  estado      TEXT NOT NULL,
  monto       INTEGER NOT NULL DEFAULT 0,
  moneda      TEXT NOT NULL DEFAULT 'COP',
  payload     JSONB,                         -- respuesta cruda de MP (auditoría)
  creado_en   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_pagos_orden ON pagos(orden_id);

-- ===== Log de webhooks recibidos (trazabilidad e idempotencia extra) =====
CREATE TABLE IF NOT EXISTS webhooks (
  id            BIGSERIAL PRIMARY KEY,
  origen        TEXT NOT NULL DEFAULT 'mercadopago',
  request_id    TEXT,
  tipo          TEXT,
  accion        TEXT,
  recurso_id    TEXT,
  firma_ok      BOOLEAN NOT NULL DEFAULT FALSE,
  procesado     BOOLEAN NOT NULL DEFAULT FALSE,
  detalle       TEXT,
  creado_en     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índice UNIQUE PARCIAL: solo aplica cuando request_id existe.
CREATE UNIQUE INDEX IF NOT EXISTS idx_webhook_unico
  ON webhooks(origen, request_id) WHERE request_id IS NOT NULL;

-- PostgreSQL NO permite usar un índice parcial con ON CONFLICT (columnas):
-- exige que el predicado se repita. La forma correcta y portable es usar
-- `ON CONFLICT (origen, request_id) WHERE request_id IS NOT NULL`, o bien
-- un INSERT ... WHERE NOT EXISTS. Se resuelve en api/webhook.js con
-- INSERT ... SELECT ... WHERE NOT EXISTS (ver registrarWebhook).

-- ===== Trigger: actualiza `actualizado_en` al modificar =====
CREATE OR REPLACE FUNCTION tocar_actualizado_en()
RETURNS TRIGGER AS $$
BEGIN
  NEW.actualizado_en = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_ordenes_updated ON ordenes;
CREATE TRIGGER trg_ordenes_updated
  BEFORE UPDATE ON ordenes
  FOR EACH ROW EXECUTE FUNCTION tocar_actualizado_en();

DROP TRIGGER IF EXISTS trg_pagos_updated ON pagos;
CREATE TRIGGER trg_pagos_updated
  BEFORE UPDATE ON pagos
  FOR EACH ROW EXECUTE FUNCTION tocar_actualizado_en();

COMMIT;

-- ============================================================
-- NOTA: los productos y variantes se siembran desde el código con
--   npm run db:seed
-- que NO sobrescribe stock ya vendido (solo crea lo que falte).
-- ============================================================
