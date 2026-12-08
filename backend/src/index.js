const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { pool, initializeDatabase } = require("./db");

const app = express();
const port = Number(process.env.PORT) || 4000;
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error("Set JWT_SECRET to a random value of at least 32 characters.");
}
const cookieName = "deposito_session";
const secureCookie = process.env.COOKIE_SECURE === "true";

app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || "http://localhost:3000",
  credentials: true,
}));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

function requireAuth(req, res, next) {
  const token = req.cookies[cookieName];
  if (!token) return res.status(401).json({ error: "Iniciá sesión para continuar." });
  try {
    req.user = jwt.verify(token, jwtSecret);
    return next();
  } catch {
    return res.status(401).json({ error: "La sesión venció. Volvé a iniciar sesión." });
  }
}

function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Esta acción requiere permisos de administrador." });
  }
  return next();
}

function cleanText(value, maxLength = 120) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function positiveInteger(value, label) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0) {
    throw new Error(`${label} debe ser un número entero igual o mayor a cero.`);
  }
  return number;
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.post("/api/auth/login", async (req, res, next) => {
  try {
    const email = cleanText(req.body.email, 254).toLowerCase();
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: "Correo o contraseña incorrectos." });
    }
    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      jwtSecret,
      { expiresIn: "12h" },
    );
    res.cookie(cookieName, token, {
      httpOnly: true,
      secure: secureCookie,
      sameSite: "lax",
      maxAge: 12 * 60 * 60 * 1000,
      path: "/",
    });
    return res.json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/auth/me", requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT id, name, email, role FROM users WHERE id = $1",
      [req.user.id],
    );
    if (!result.rows[0]) return res.status(401).json({ error: "La cuenta ya no está disponible." });
    return res.json({ user: publicUser(result.rows[0]) });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/auth/logout", (_req, res) => {
  res.clearCookie(cookieName, { httpOnly: true, secure: secureCookie, sameSite: "lax", path: "/" });
  res.json({ ok: true });
});

app.get("/api/dashboard", requireAuth, async (_req, res, next) => {
  try {
    const [summary, activity] = await Promise.all([
      pool.query(`
        SELECT COUNT(*) FILTER (WHERE active) AS total_products,
               COUNT(*) FILTER (WHERE active AND stock <= min_stock) AS low_stock,
               COALESCE(SUM(stock) FILTER (WHERE active), 0) AS total_units,
               COUNT(*) FILTER (WHERE active AND stock = 0) AS out_of_stock
        FROM products
      `),
      pool.query(`
        SELECT m.id, m.type, m.quantity, m.before_stock, m.after_stock, m.note, m.created_at,
               p.name AS product_name, p.sku, p.unit, u.name AS user_name
        FROM stock_movements m
        JOIN products p ON p.id = m.product_id
        JOIN users u ON u.id = m.user_id
        ORDER BY m.created_at DESC LIMIT 8
      `),
    ]);
    return res.json({ summary: summary.rows[0], activity: activity.rows });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/products", requireAuth, async (req, res, next) => {
  try {
    const query = cleanText(req.query.q, 100);
    const result = await pool.query(
      `SELECT * FROM products
       WHERE active = TRUE AND ($1 = '' OR sku ILIKE $2 OR name ILIKE $2 OR category ILIKE $2 OR location ILIKE $2)
       ORDER BY name`,
      [query, `%${query}%`],
    );
    return res.json({ products: result.rows });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/products", requireAuth, requireAdmin, async (req, res, next) => {
  let client;
  try {
    const { sku, name, category, location, unit } = req.body;
    const cleanSku = cleanText(sku, 40).toUpperCase();
    const cleanName = cleanText(name, 120);
    const cleanCategory = cleanText(category, 80);
    const cleanLocation = cleanText(location, 40).toUpperCase();
    const cleanUnit = cleanText(unit, 24) || "u.";
    if (!cleanSku || !cleanName || !cleanCategory || !cleanLocation) {
      return res.status(400).json({ error: "Completá código, producto, categoría y ubicación." });
    }
    const stock = positiveInteger(req.body.stock ?? 0, "El stock");
    const minStock = positiveInteger(req.body.min_stock ?? 0, "El mínimo");
    client = await pool.connect();
    await client.query("BEGIN");
    const result = await client.query(
      `INSERT INTO products (sku, name, category, location, unit, stock, min_stock)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [cleanSku, cleanName, cleanCategory, cleanLocation, cleanUnit, stock, minStock],
    );
    if (stock > 0) {
      await client.query(
        `INSERT INTO stock_movements (product_id, user_id, type, quantity, before_stock, after_stock, note)
         VALUES ($1, $2, 'in', $3, 0, $3, 'Stock inicial')`,
        [result.rows[0].id, req.user.id, stock],
      );
    }
    await client.query("COMMIT");
    return res.status(201).json({ product: result.rows[0] });
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    if (error.code === "23505") return res.status(409).json({ error: "Ya existe un producto con ese código." });
    if (error.message.includes("debe ser un número")) return res.status(400).json({ error: error.message });
    return next(error);
  } finally {
    if (client) client.release();
  }
});

app.patch("/api/products/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id)) return res.status(400).json({ error: "Identificador inválido." });
    const { sku, name, category, location, unit } = req.body;
    const cleanSku = cleanText(sku, 40).toUpperCase();
    const cleanName = cleanText(name, 120);
    const cleanCategory = cleanText(category, 80);
    const cleanLocation = cleanText(location, 40).toUpperCase();
    if (!cleanSku || !cleanName || !cleanCategory || !cleanLocation) {
      return res.status(400).json({ error: "Completá código, producto, categoría y ubicación." });
    }
    const minStock = positiveInteger(req.body.min_stock, "El mínimo");
    const result = await pool.query(
      `UPDATE products SET sku = $1, name = $2, category = $3, location = $4,
       unit = $5, min_stock = $6, updated_at = NOW()
       WHERE id = $7 AND active = TRUE RETURNING *`,
      [cleanSku, cleanName, cleanCategory, cleanLocation, cleanText(unit, 24) || "u.", minStock, id],
    );
    if (!result.rows[0]) return res.status(404).json({ error: "No encontramos ese producto." });
    return res.json({ product: result.rows[0] });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ error: "Ya existe un producto con ese código." });
    if (error.message.includes("debe ser un número")) return res.status(400).json({ error: error.message });
    return next(error);
  }
});

app.delete("/api/products/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id)) return res.status(400).json({ error: "Identificador inválido." });
    const result = await pool.query(
      "UPDATE products SET active = FALSE, updated_at = NOW() WHERE id = $1 AND active = TRUE RETURNING id",
      [id],
    );
    if (!result.rows[0]) return res.status(404).json({ error: "No encontramos ese producto." });
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/movements", requireAuth, async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);
    const result = await pool.query(
      `SELECT m.id, m.type, m.quantity, m.before_stock, m.after_stock, m.note, m.created_at,
              p.name AS product_name, p.sku, p.unit, p.location, u.name AS user_name
       FROM stock_movements m
       JOIN products p ON p.id = m.product_id
       JOIN users u ON u.id = m.user_id
       ORDER BY m.created_at DESC LIMIT $1`,
      [limit],
    );
    return res.json({ movements: result.rows });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/movements", requireAuth, async (req, res, next) => {
  const client = await pool.connect();
  try {
    const productId = Number(req.body.product_id);
    const type = cleanText(req.body.type, 20);
    const quantity = positiveInteger(req.body.quantity, "La cantidad");
    const note = cleanText(req.body.note, 240);
    if (!Number.isSafeInteger(productId) || !["in", "out"].includes(type) || quantity < 1) {
      return res.status(400).json({ error: "Seleccioná un producto, un tipo y una cantidad válida." });
    }
    await client.query("BEGIN");
    const product = await client.query(
      "SELECT * FROM products WHERE id = $1 AND active = TRUE FOR UPDATE",
      [productId],
    );
    if (!product.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "No encontramos ese producto." });
    }
    const before = product.rows[0].stock;
    const after = type === "in" ? before + quantity : before - quantity;
    if (!Number.isSafeInteger(after) || after < 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({ error: `Stock insuficiente. Disponible: ${before} ${product.rows[0].unit}.` });
    }
    await client.query("UPDATE products SET stock = $1, updated_at = NOW() WHERE id = $2", [after, productId]);
    const movement = await client.query(
      `INSERT INTO stock_movements (product_id, user_id, type, quantity, before_stock, after_stock, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [productId, req.user.id, type, quantity, before, after, note],
    );
    await client.query("COMMIT");
    return res.status(201).json({ movement: movement.rows[0], stock: after });
  } catch (error) {
    await client.query("ROLLBACK");
    if (error.message.includes("debe ser un número")) return res.status(400).json({ error: error.message });
    return next(error);
  } finally {
    client.release();
  }
});

app.get("/api/reports", requireAuth, async (_req, res, next) => {
  try {
    const [categories, monthly, topProducts] = await Promise.all([
      pool.query(`
        SELECT category, COUNT(*)::integer AS products, COALESCE(SUM(stock), 0)::integer AS units,
               COUNT(*) FILTER (WHERE stock <= min_stock)::integer AS low_stock
        FROM products WHERE active = TRUE GROUP BY category ORDER BY category
      `),
      pool.query(`
        SELECT TO_CHAR(day, 'DD/MM') AS date,
               COALESCE(SUM(quantity) FILTER (WHERE type = 'in'), 0)::integer AS incoming,
               COALESCE(SUM(quantity) FILTER (WHERE type = 'out'), 0)::integer AS outgoing
        FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, INTERVAL '1 day') AS calendar(day)
        LEFT JOIN stock_movements ON created_at >= day AND created_at < day + INTERVAL '1 day'
        GROUP BY day ORDER BY day
      `),
      pool.query(`
        SELECT p.name, p.sku, COALESCE(SUM(m.quantity) FILTER (WHERE m.type = 'out'), 0)::integer AS outgoing
        FROM products p LEFT JOIN stock_movements m ON m.product_id = p.id
        WHERE p.active = TRUE GROUP BY p.id ORDER BY outgoing DESC, p.name LIMIT 5
      `),
    ]);
    return res.json({
      categories: categories.rows,
      weekly: monthly.rows,
      topProducts: topProducts.rows,
    });
  } catch (error) {
    return next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  return res.status(500).json({ error: "Ocurrió un error inesperado. Intentá nuevamente." });
});

initializeDatabase()
  .then(() => app.listen(port, () => console.log(`API lista en el puerto ${port}`)))
  .catch((error) => {
    console.error("No se pudo inicializar la base de datos:", error);
    process.exit(1);
  });
