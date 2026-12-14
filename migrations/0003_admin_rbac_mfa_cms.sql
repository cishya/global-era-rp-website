-- 0003_admin_rbac_mfa_cms.sql
-- Non-destructive additive schema for Bort Studios Admin Dashboard:
-- RBAC staff assignments, TOTP MFA, order delivery status, CMS announcements/overrides, and audit logs.

-- 1. Order delivery tracking columns (additive on existing orders table)
ALTER TABLE orders ADD COLUMN delivery_status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE orders ADD COLUMN delivery_note TEXT;
ALTER TABLE orders ADD COLUMN delivered_at TEXT;

-- 2. Session MFA verification timestamp
ALTER TABLE sessions ADD COLUMN mfa_verified_at INTEGER;

-- 3. Staff Role-Based Access Control (separate from base users.role CHECK constraint)
CREATE TABLE IF NOT EXISTS staff_assignments (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  staff_role TEXT NOT NULL CHECK (
    staff_role IN ('owner', 'admin', 'catalog_manager', 'support_agent', 'content_editor')
  ),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  assigned_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 4. Encrypted TOTP Multi-Factor Authentication credentials
CREATE TABLE IF NOT EXISTS user_mfa (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  totp_secret_encrypted TEXT NOT NULL,
  is_enabled INTEGER NOT NULL DEFAULT 0 CHECK (is_enabled IN (0, 1)),
  recovery_hashes_json TEXT NOT NULL DEFAULT '[]',
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 5. Supported Website Announcements & News (only published entries appear publicly)
CREATE TABLE IF NOT EXISTS site_announcements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  badge_label TEXT NOT NULL DEFAULT 'ANNOUNCEMENT',
  cta_label TEXT,
  cta_href TEXT,
  severity TEXT NOT NULL DEFAULT 'beta' CHECK (severity IN ('info', 'beta', 'maintenance')),
  is_published INTEGER NOT NULL DEFAULT 0 CHECK (is_published IN (0, 1)),
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Seed one unpublished sample draft so default public layout stays 100% unchanged until published
INSERT OR IGNORE INTO site_announcements (
  id, title, message, badge_label, cta_label, cta_href, severity, is_published
) VALUES (
  'ann-beta-wave-01',
  'Closed Beta Registration Preparing',
  'Citizen pre-registration and Web Shop placeholder storefront are open for community preview ahead of Wave 01.',
  'STUDIO NEWS',
  'View Beta Plan',
  '#beta',
  'beta',
  0
);

-- 6. Targeted safe CMS overrides (disabled by default so existing website copy remains unchanged)
CREATE TABLE IF NOT EXISTS site_cms_overrides (
  key TEXT PRIMARY KEY,
  section TEXT NOT NULL CHECK (section IN ('hero', 'beta', 'shop')),
  label TEXT NOT NULL,
  value_text TEXT NOT NULL,
  is_enabled INTEGER NOT NULL DEFAULT 0 CHECK (is_enabled IN (0, 1)),
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO site_cms_overrides (key, section, label, value_text, is_enabled) VALUES
('hero.betaPill', 'hero', 'Hero Top Status Pill (Override)', 'BETA TEST — COMING SOON', 0),
('beta.entryTitle', 'beta', 'Beta Section Invite Heading (Override)', 'How to Join the Closed Beta', 0),
('shop.noticeHeadline', 'shop', 'Shop Notice Headline Override', 'Placeholder Storefront — Demo Checkout Only', 0);

-- 7. Immutable Sensitive Action Audit Trail
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  actor_username TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  ip_address TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON admin_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON admin_audit_logs(actor_user_id, created_at DESC);
