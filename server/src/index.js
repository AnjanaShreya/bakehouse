import crypto from 'node:crypto';
import fs from 'node:fs';
import express from 'express';
import cors from 'cors';
import { pool } from './db.js';

const PRODUCTS_FILE = new URL('../data/products.json', import.meta.url);
const CONTENT_FILE = new URL('../data/content.json', import.meta.url);

const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'bakehouse2026';
const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(`${ADMIN_USER}:${ADMIN_PASSWORD}:bakehouse-secret`).digest('hex');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

function readJson(fileUrl, fallback) {
  try {
    return JSON.parse(fs.readFileSync(fileUrl, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(fileUrl, data) {
  fs.writeFileSync(fileUrl, JSON.stringify(data, null, 2), 'utf8');
}

function mapProductRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    category: row.category,
    name: row.name,
    price: row.price,
    unit: row.unit || '',
    description: row.description || '',
    tags: Array.isArray(row.tags) ? row.tags : [],
    ingredients: Array.isArray(row.ingredients) ? row.ingredients : [],
    shelfLife: row.shelf_life || '',
    image: row.image || '',
    badge: row.badge || '',
    isSpecial: Boolean(row.is_special),
    isEggless: row.is_eggless !== false,
    isCustomizable: Boolean(row.is_customizable),
  };
}

function signToken(username) {
  const payload = Buffer.from(
    JSON.stringify({ user: username, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const session = verifyToken(token);
  if (!session) return res.status(401).json({ error: 'Unauthorized' });
  req.admin = session;
  next();
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

/* ---------- Health ---------- */
app.get('/api/health', async (_req, res) => {
  if (!pool) return res.json({ ok: true, db: 'json' });
  try {
    const { rows } = await pool.query('SELECT current_database() AS database, current_user AS role');
    res.json({ ok: true, db: 'postgres', ...rows[0] });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, db: 'error', error: e.message });
  }
});

/* ---------- Auth ---------- */
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!safeEqual(username, ADMIN_USER) || !safeEqual(password, ADMIN_PASSWORD)) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }
  const token = signToken(ADMIN_USER);
  res.json({ token, user: ADMIN_USER });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.admin.user });
});

/* ---------- Image Upload (Stored in Neon Postgres) ---------- */
const ALLOWED_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']);

app.post('/api/upload', requireAuth, async (req, res) => {
  const { dataUrl } = req.body || {};
  if (!dataUrl || typeof dataUrl !== 'string') {
    return res.status(400).json({ error: 'No image data provided' });
  }
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) {
    return res.status(400).json({ error: 'Invalid image format' });
  }
  const mime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  if (!ALLOWED_MIME.has(mime)) {
    return res.status(400).json({ error: 'Only JPG, PNG, WebP, or GIF images are allowed' });
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 6 * 1024 * 1024) {
    return res.status(400).json({ error: 'Image must be smaller than 6 MB' });
  }
  if (!pool) {
    return res.status(503).json({ error: 'Database is required for image uploads' });
  }
  try {
    const id = crypto.randomUUID();
    await pool.query(
      'INSERT INTO images (id, mime_type, data) VALUES ($1, $2, $3)',
      [id, mime, buffer]
    );
    res.status(201).json({ url: `/api/images/${id}`, id });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not save image to database' });
  }
});

app.get('/api/images/:id', async (req, res) => {
  if (!pool) return res.status(503).end();
  try {
    const { rows } = await pool.query(
      'SELECT mime_type, data FROM images WHERE id = $1',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Image not found' });
    res.setHeader('Content-Type', rows[0].mime_type);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(rows[0].data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not load image' });
  }
});

/* ---------- Site Content ---------- */
app.get('/api/content', async (_req, res) => {
  try {
    if (!pool) return res.json(readJson(CONTENT_FILE, {}));
    const { rows } = await pool.query('SELECT data FROM site_content WHERE id = 1');
    if (!rows.length) return res.json(readJson(CONTENT_FILE, {}));
    res.json(rows[0].data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not load site content' });
  }
});

app.put('/api/content', requireAuth, async (req, res) => {
  if (!req.body || typeof req.body !== 'object') {
    return res.status(400).json({ error: 'Invalid content payload' });
  }
  try {
    if (!pool) {
      writeJson(CONTENT_FILE, req.body);
      return res.json(req.body);
    }
    const { rows } = await pool.query(
      `INSERT INTO site_content (id, data, updated_at)
       VALUES (1, $1::jsonb, now())
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
       RETURNING data`,
      [JSON.stringify(req.body)]
    );
    res.json(rows[0].data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not save site content' });
  }
});

/* ---------- Products ---------- */
app.get('/api/products', async (_req, res) => {
  try {
    if (!pool) return res.json(readJson(PRODUCTS_FILE, []));
    const { rows } = await pool.query(
      `SELECT id, slug, category, name, price, unit, description, tags,
              ingredients, shelf_life, image, badge, is_special, is_eggless, is_customizable
       FROM products
       ORDER BY id`
    );
    res.json(rows.map(mapProductRow));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not load products' });
  }
});

app.post('/api/products', requireAuth, async (req, res) => {
  const p = req.body || {};
  if (!p.name || !p.category) return res.status(400).json({ error: 'Name and category are required' });
  const slug = (p.slug || p.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const product = {
    slug,
    category: p.category,
    name: p.name,
    price: Number(p.price) || 0,
    unit: p.unit || '',
    description: p.description || '',
    tags: Array.isArray(p.tags) ? p.tags : [],
    ingredients: Array.isArray(p.ingredients) ? p.ingredients : [],
    shelfLife: p.shelfLife || '',
    image: p.image || '',
    badge: p.badge || '',
    isSpecial: Boolean(p.isSpecial),
    isEggless: p.isEggless !== false,
    isCustomizable: Boolean(p.isCustomizable),
  };

  try {
    if (!pool) {
      const list = readJson(PRODUCTS_FILE, []);
      if (list.some((item) => item.slug === slug)) {
        return res.status(409).json({ error: 'An item with this slug already exists' });
      }
      list.push(product);
      writeJson(PRODUCTS_FILE, list);
      return res.status(201).json(product);
    }
    const { rows } = await pool.query(
      `INSERT INTO products (slug, category, name, price, unit, description, tags, ingredients, shelf_life, image, badge, is_special, is_eggless, is_customizable)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING id, slug, category, name, price, unit, description, tags, ingredients, shelf_life, image, badge, is_special, is_eggless, is_customizable`,
      [
        product.slug,
        product.category,
        product.name,
        product.price,
        product.unit,
        product.description,
        product.tags,
        product.ingredients,
        product.shelfLife,
        product.image,
        product.badge,
        product.isSpecial,
        product.isEggless,
        product.isCustomizable,
      ]
    );
    res.status(201).json(mapProductRow(rows[0]));
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'An item with this slug already exists' });
    console.error(e);
    res.status(500).json({ error: 'Could not create product' });
  }
});

app.put('/api/products/:slug', requireAuth, async (req, res) => {
  const targetSlug = req.params.slug;
  const p = req.body || {};
  try {
    if (!pool) {
      const list = readJson(PRODUCTS_FILE, []);
      const idx = list.findIndex((item) => item.slug === targetSlug);
      if (idx === -1) return res.status(404).json({ error: 'Product not found' });
      list[idx] = { ...list[idx], ...p, slug: targetSlug, price: Number(p.price ?? list[idx].price) || 0 };
      writeJson(PRODUCTS_FILE, list);
      return res.json(list[idx]);
    }
    const { rows } = await pool.query(
      `UPDATE products
       SET category=$1, name=$2, price=$3, unit=$4, description=$5, tags=$6,
           ingredients=$7, shelf_life=$8, image=$9, badge=$10,
           is_special=$11, is_eggless=$12, is_customizable=$13, updated_at=now()
       WHERE slug=$14
       RETURNING id, slug, category, name, price, unit, description, tags, ingredients, shelf_life, image, badge, is_special, is_eggless, is_customizable`,
      [
        p.category,
        p.name,
        Number(p.price) || 0,
        p.unit || '',
        p.description || '',
        Array.isArray(p.tags) ? p.tags : [],
        Array.isArray(p.ingredients) ? p.ingredients : [],
        p.shelfLife || '',
        p.image || '',
        p.badge || '',
        Boolean(p.isSpecial),
        p.isEggless !== false,
        Boolean(p.isCustomizable),
        targetSlug,
      ]
    );
    if (!rows.length) return res.status(404).json({ error: 'Product not found' });
    res.json(mapProductRow(rows[0]));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not update product' });
  }
});

app.delete('/api/products/:slug', requireAuth, async (req, res) => {
  const targetSlug = req.params.slug;
  try {
    if (!pool) {
      const list = readJson(PRODUCTS_FILE, []);
      const next = list.filter((item) => item.slug !== targetSlug);
      if (next.length === list.length) return res.status(404).json({ error: 'Product not found' });
      writeJson(PRODUCTS_FILE, next);
      return res.json({ deleted: targetSlug });
    }
    const { rowCount } = await pool.query('DELETE FROM products WHERE slug=$1', [targetSlug]);
    if (!rowCount) return res.status(404).json({ error: 'Product not found' });
    res.json({ deleted: targetSlug });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not delete product' });
  }
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`API ready on :${port} (${pool ? 'Neon Postgres' : 'JSON fallback'})`);
});
