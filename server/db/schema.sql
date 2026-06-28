-- ===================================================
-- KafePro Database Schema
-- SQLite — auto-created on server start
-- ===================================================

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'kasir' CHECK(role IN ('owner','manager','kasir')),
  name TEXT NOT NULL,
  permissions TEXT NOT NULL DEFAULT '{}',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  whatsapp TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  tier TEXT NOT NULL DEFAULT 'Bronze' CHECK(tier IN ('Bronze','Silver','Gold','Platinum')),
  points INTEGER NOT NULL DEFAULT 0,
  referral TEXT NOT NULL DEFAULT '',
  join_date TEXT NOT NULL DEFAULT (date('now','localtime')),
  total_spend REAL NOT NULL DEFAULT 0,
  visit_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  price REAL NOT NULL,
  category TEXT NOT NULL,
  image TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no TEXT NOT NULL,
  table_no TEXT NOT NULL DEFAULT '',
  subtotal REAL NOT NULL,
  discount_pct REAL NOT NULL DEFAULT 0,
  discount_amt REAL NOT NULL DEFAULT 0,
  tax_amt REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL,
  pay_method TEXT NOT NULL DEFAULT 'cash' CHECK(pay_method IN ('cash','transfer','qris')),
  cash_received REAL,
  change_amt REAL,
  customer_id INTEGER,
  customer_name TEXT,
  cashier_name TEXT NOT NULL DEFAULT '',
  shift TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE TABLE IF NOT EXISTS transaction_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  transaction_id INTEGER NOT NULL,
  product_name TEXT NOT NULL,
  qty INTEGER NOT NULL,
  price REAL NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (transaction_id) REFERENCES transactions(id)
);

CREATE TABLE IF NOT EXISTS stock_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  unit TEXT NOT NULL DEFAULT 'pcs',
  stock_current REAL NOT NULL DEFAULT 0,
  stock_min REAL NOT NULL DEFAULT 0,
  stock_max REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS goods_receipts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  receipt_no TEXT NOT NULL,
  product_id INTEGER,
  product_name TEXT NOT NULL,
  qty_requested REAL NOT NULL,
  qty_received REAL NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'pcs',
  from_warehouse TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','partial','received','rejected')),
  request_date TEXT NOT NULL DEFAULT (date('now','localtime')),
  receive_date TEXT,
  notes TEXT NOT NULL DEFAULT '',
  qc_passed INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES stock_items(id)
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

-- ===================================================
-- Log mutasi stok untuk audit trail
-- ===================================================
CREATE TABLE IF NOT EXISTS stock_mutations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  stock_item_id INTEGER NOT NULL,
  item_name TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('in_receipt','sale','adjustment','retur','transfer')),
  qty_change REAL NOT NULL,
  qty_before REAL NOT NULL,
  qty_after REAL NOT NULL,
  reference_id INTEGER,
  reference_type TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (stock_item_id) REFERENCES stock_items(id)
);

-- ===================================================
-- Tracking shift kasir buka/tutup
-- ===================================================
CREATE TABLE IF NOT EXISTS shifts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cashier_id INTEGER NOT NULL,
  cashier_name TEXT NOT NULL,
  outlet_name TEXT NOT NULL DEFAULT '',
  start_time TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  end_time TEXT,
  start_cash REAL NOT NULL DEFAULT 0,
  end_cash_counted REAL,
  total_transactions INTEGER NOT NULL DEFAULT 0,
  total_omset REAL NOT NULL DEFAULT 0,
  total_tax REAL NOT NULL DEFAULT 0,
  total_cash_sales REAL NOT NULL DEFAULT 0,
  total_transfer_sales REAL NOT NULL DEFAULT 0,
  total_qris_sales REAL NOT NULL DEFAULT 0,
  cash_difference REAL,
  denomination_detail TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed')),
  FOREIGN KEY (cashier_id) REFERENCES users(id)
);

-- ===================================================
-- Promosi & voucher
-- ===================================================
CREATE TABLE IF NOT EXISTS promotions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('discount_pct','discount_amt','voucher','buy_x_get_y')),
  value REAL NOT NULL DEFAULT 0,
  min_purchase REAL NOT NULL DEFAULT 0,
  start_date TEXT,
  end_date TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  usage_count INTEGER NOT NULL DEFAULT 0,
  max_usage INTEGER,
  applicable_products TEXT NOT NULL DEFAULT '[]',
  applicable_categories TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

-- ===================================================
-- Indeks performa
-- ===================================================
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_transaction_items_txid ON transaction_items(transaction_id);
CREATE INDEX IF NOT EXISTS idx_stock_mutations_item ON stock_mutations(stock_item_id);
CREATE INDEX IF NOT EXISTS idx_stock_mutations_date ON stock_mutations(created_at);
CREATE INDEX IF NOT EXISTS idx_shifts_cashier ON shifts(cashier_id);
CREATE INDEX IF NOT EXISTS idx_goods_receipts_status ON goods_receipts(status);
