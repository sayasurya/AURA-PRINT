-- AuraPrint Initial Schema for Cloudflare D1
-- Multi-tenant Shop Counter, Cloud Customer Queue & Analytics

CREATE TABLE IF NOT EXISTS shops (
  shop_id TEXT PRIMARY KEY,
  shop_name TEXT NOT NULL,
  owner_name TEXT DEFAULT '',
  owner_email TEXT DEFAULT '',
  device_id TEXT DEFAULT '',
  status TEXT DEFAULT 'online',
  last_active_at INTEGER DEFAULT (strftime('%s', 'now') * 1000),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS print_jobs (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT DEFAULT '',
  file_key TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER DEFAULT 0,
  content_type TEXT DEFAULT 'application/pdf',
  pages INTEGER DEFAULT 1,
  copies INTEGER DEFAULT 1,
  color_mode TEXT DEFAULT 'bw',
  paper_size TEXT DEFAULT 'A4',
  orientation TEXT DEFAULT 'portrait',
  is_card INTEGER DEFAULT 0,
  card_layout TEXT DEFAULT '',
  total_price REAL DEFAULT 0.0,
  payment_status TEXT DEFAULT 'unpaid',
  status TEXT DEFAULT 'pending',
  client_session_id TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now')),
  printed_at TEXT DEFAULT NULL,
  FOREIGN KEY (shop_id) REFERENCES shops(shop_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_print_jobs_shop_status ON print_jobs(shop_id, status);
CREATE INDEX IF NOT EXISTS idx_print_jobs_created_at ON print_jobs(created_at);

CREATE TABLE IF NOT EXISTS shop_analytics (
  shop_id TEXT PRIMARY KEY,
  total_prints INTEGER DEFAULT 0,
  total_pages_printed INTEGER DEFAULT 0,
  total_scans INTEGER DEFAULT 0,
  total_revenue REAL DEFAULT 0.0,
  last_order_at TEXT DEFAULT NULL,
  FOREIGN KEY (shop_id) REFERENCES shops(shop_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT DEFAULT '',
  details TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

-- Seed initial default studio shop so initial testing works immediately
INSERT OR IGNORE INTO shops (shop_id, shop_name, owner_name, owner_email, status)
VALUES ('default_studio', 'AuraPrint Studio', 'Studio Manager', 'suryasaya096@gmail.com', 'online');

INSERT OR IGNORE INTO shop_analytics (shop_id, total_prints, total_pages_printed, total_scans, total_revenue)
VALUES ('default_studio', 0, 0, 0, 0.0);
