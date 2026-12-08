const { Pool } = require("pg");
const bcrypt = require("bcryptjs");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function initializeDatabase() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const operatorEmail = process.env.OPERATOR_EMAIL;
  const operatorPassword = process.env.OPERATOR_PASSWORD;
  if (!adminEmail || !adminPassword || !operatorEmail || !operatorPassword) {
    throw new Error("Set ADMIN_EMAIL, ADMIN_PASSWORD, OPERATOR_EMAIL and OPERATOR_PASSWORD.");
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'operator')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      location TEXT NOT NULL,
      unit TEXT NOT NULL DEFAULT 'u.',
      stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
      min_stock INTEGER NOT NULL DEFAULT 0 CHECK (min_stock >= 0),
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS stock_movements (
      id SERIAL PRIMARY KEY,
      product_id INTEGER NOT NULL REFERENCES products(id),
      user_id INTEGER NOT NULL REFERENCES users(id),
      type TEXT NOT NULL CHECK (type IN ('in', 'out')),
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      before_stock INTEGER NOT NULL,
      after_stock INTEGER NOT NULL CHECK (after_stock >= 0),
      note TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS movements_created_at_idx ON stock_movements(created_at DESC);
    CREATE INDEX IF NOT EXISTS movements_product_id_idx ON stock_movements(product_id);
  `);

  const adminHash = await bcrypt.hash(adminPassword, 10);
  const operatorHash = await bcrypt.hash(operatorPassword, 10);
  await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'admin'), ($4, $5, $6, 'operator')
     ON CONFLICT (email) DO NOTHING`,
    ["Administrador", adminEmail, adminHash, "Operador de depósito", operatorEmail, operatorHash],
  );

  const samples = [
    ["TOR-001", "Tornillo hexagonal M8", "Fijaciones", "A-01-03", "caja", 128, 40],
    ["CIN-014", "Cinta de embalar 48 mm", "Embalaje", "B-02-01", "rollo", 34, 20],
    ["GUA-008", "Guantes de nitrilo", "Seguridad", "C-01-02", "par", 12, 15],
    ["CAJ-022", "Caja corrugada 40×30", "Embalaje", "B-03-04", "unidad", 86, 25],
    ["DIS-006", "Disco de corte 115 mm", "Herramientas", "A-04-02", "unidad", 7, 12],
    ["LUB-003", "Lubricante multiuso 400 ml", "Mantenimiento", "D-01-01", "lata", 19, 8],
    ["TAR-031", "Tarugo nylon 8 mm", "Fijaciones", "A-01-04", "bolsa", 52, 18],
    ["ETI-011", "Etiqueta térmica 100×150", "Embalaje", "B-01-02", "rollo", 5, 10],
  ];
  for (const sample of samples) {
    await pool.query(
      `INSERT INTO products (sku, name, category, location, unit, stock, min_stock)
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (sku) DO NOTHING`,
      sample,
    );
  }
}

module.exports = { pool, initializeDatabase };
