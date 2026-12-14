-- 0005_game_fulfillment_queue.sql
-- Non-destructive additive schema for website-side game server fulfillment queue,
-- delivery audit/failure logs, and S2S HTTP replay protection.
-- Integration remains disabled by default via GAME_INTEGRATION_ENABLED="false".

CREATE TABLE IF NOT EXISTS delivery_queue (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  order_item_id TEXT NOT NULL UNIQUE REFERENCES order_items(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  product_slug TEXT NOT NULL,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity >= 1),
  ge_coins_total INTEGER NOT NULL DEFAULT 0 CHECK (ge_coins_total >= 0),
  target_handle TEXT NOT NULL,
  player_identifier TEXT,
  is_sandbox INTEGER NOT NULL DEFAULT 0 CHECK (is_sandbox IN (0, 1)),
  delivery_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    delivery_status IN ('pending', 'claimed', 'deferred', 'failed', 'delivered', 'hold', 'canceled')
  ),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  max_attempts INTEGER NOT NULL DEFAULT 10 CHECK (max_attempts >= 1),
  claimed_by_server TEXT,
  claim_token TEXT,
  claimed_at TEXT,
  lease_expires_at TEXT,
  next_retry_at TEXT,
  last_error_code TEXT,
  last_error_message TEXT,
  acknowledgment_key TEXT UNIQUE,
  game_tx_id TEXT,
  delivered_by_server TEXT,
  delivered_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_delivery_queue_poll
  ON delivery_queue(delivery_status, next_retry_at, lease_expires_at, created_at);

CREATE INDEX IF NOT EXISTS idx_delivery_queue_order
  ON delivery_queue(order_id);

CREATE INDEX IF NOT EXISTS idx_delivery_queue_player
  ON delivery_queue(user_id, player_identifier);

CREATE TABLE IF NOT EXISTS delivery_logs (
  id TEXT PRIMARY KEY,
  delivery_id TEXT NOT NULL REFERENCES delivery_queue(id) ON DELETE CASCADE,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (
    event_type IN ('enqueued', 'claimed', 'deferred', 'failed', 'delivered', 'requeued', 'held', 'canceled')
  ),
  server_id TEXT,
  attempt_number INTEGER NOT NULL DEFAULT 0,
  claim_token TEXT,
  error_code TEXT,
  error_message TEXT,
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_delivery_logs_delivery
  ON delivery_logs(delivery_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_delivery_logs_order
  ON delivery_logs(order_id, created_at DESC);

CREATE TABLE IF NOT EXISTS game_s2s_replays (
  nonce_key TEXT PRIMARY KEY,
  server_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_game_s2s_replays_exp
  ON game_s2s_replays(expires_at);
