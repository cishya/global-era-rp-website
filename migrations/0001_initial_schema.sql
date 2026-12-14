-- 0001_initial_schema.sql
-- Non-destructive initial schema for Global Era RP Web Shop & Citizen Accounts

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_iterations INTEGER NOT NULL DEFAULT 100000,
  platform TEXT NOT NULL DEFAULT 'Mobile / PC' CHECK (platform IN ('Mobile', 'PC', 'Mobile / PC')),
  role TEXT NOT NULL DEFAULT 'player' CHECK (role IN ('player', 'admin')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS player_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  external_player_id TEXT UNIQUE,
  external_platform TEXT CHECK (external_platform IS NULL OR external_platform IN ('Mobile', 'PC', 'Mobile / PC')),
  linked_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK (category IN ('currency', 'vip', 'items', 'digital')),
  name TEXT NOT NULL,
  short_description TEXT NOT NULL,
  full_description TEXT NOT NULL,
  sample_price_cents INTEGER NOT NULL CHECK (sample_price_cents >= 0),
  currency_code TEXT NOT NULL DEFAULT 'USD',
  is_placeholder INTEGER NOT NULL DEFAULT 1 CHECK (is_placeholder IN (0, 1)),
  ge_coins_included INTEGER CHECK (ge_coins_included IS NULL OR ge_coins_included >= 0),
  badge_label TEXT,
  image_url TEXT NOT NULL,
  image_alt TEXT NOT NULL,
  includes_json TEXT NOT NULL DEFAULT '[]',
  delivery_method TEXT NOT NULL,
  platforms TEXT NOT NULL,
  featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_products_active_sort ON products(is_active, sort_order);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status TEXT NOT NULL CHECK (status IN ('awaiting_provider', 'pending_payment', 'paid', 'failed', 'canceled')),
  payment_status TEXT NOT NULL CHECK (payment_status IN ('unconfigured', 'pending', 'paid', 'failed', 'canceled', 'refunded')),
  payment_provider TEXT NOT NULL DEFAULT 'unconfigured',
  subtotal_cents INTEGER NOT NULL CHECK (subtotal_cents >= 0),
  total_ge_coins INTEGER NOT NULL DEFAULT 0 CHECK (total_ge_coins >= 0),
  currency_code TEXT NOT NULL DEFAULT 'USD',
  target_handle TEXT NOT NULL,
  external_player_id_snapshot TEXT,
  idempotency_key TEXT NOT NULL,
  provider_checkout_id TEXT,
  failure_reason TEXT,
  is_demo INTEGER NOT NULL DEFAULT 1 CHECK (is_demo IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  paid_at TEXT,
  canceled_at TEXT,
  UNIQUE(user_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_orders_user_created ON orders(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  product_slug_snapshot TEXT NOT NULL,
  product_name_snapshot TEXT NOT NULL,
  unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
  ge_coins_snapshot INTEGER NOT NULL DEFAULT 0 CHECK (ge_coins_snapshot >= 0),
  quantity INTEGER NOT NULL CHECK (quantity >= 1 AND quantity <= 10),
  line_total_cents INTEGER NOT NULL CHECK (line_total_cents >= 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

CREATE TABLE IF NOT EXISTS payment_attempts (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  attempt_number INTEGER NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  provider_session_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('created', 'pending', 'succeeded', 'failed', 'canceled', 'unconfigured')),
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_payment_attempts_order_id ON payment_attempts(order_id);

CREATE TABLE IF NOT EXISTS webhook_events (
  provider_event_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  event_type TEXT NOT NULL,
  order_id TEXT,
  payload_sha256 TEXT NOT NULL,
  received_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_reset_ms INTEGER NOT NULL
);
