import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import { pool } from './db.js';

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function verifyPassword(password, storedHash) {
  if (!password || !storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const stored = Buffer.from(keyHex, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

const app = express();
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean)
  : null;
app.use(cors(allowedOrigins ? { origin: allowedOrigins } : undefined));
app.use(express.json({ limit: '10mb' }));

// Lightweight in-memory cache (60s TTL, invalidated immediately on admin writes)
const CACHE_TTL_MS = 60_000;
const cache = {
  content: { data: null, exp: 0 },
  products: { data: null, exp: 0 },
};

function getCached(key) {
  const entry = cache[key];
  if (entry.data !== null && entry.exp > Date.now()) return entry.data;
  return null;
}

function setCached(key, data) {
  cache[key] = { data, exp: Date.now() + CACHE_TTL_MS };
}

function clearCache(key) {
  cache[key] = { data: null, exp: 0 };
}

function mapProductRow(row) {
  const imgs = Array.isArray(row.images) && row.images.length
    ? row.images.filter(Boolean)
    : row.image
      ? [row.image]
      : [];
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
    image: imgs[0] || row.image || '',
    images: imgs,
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

/* ---------- Health ---------- */
app.get('/api/health', async (_req, res) => {
  if (!pool) return res.status(503).json({ ok: false, db: 'missing' });
  try {
    const { rows } = await pool.query('SELECT current_database() AS database, current_user AS role');
    res.json({ ok: true, db: 'postgres', ...rows[0] });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, db: 'error', error: e.message });
  }
});

/* ---------- Auth (Hashed in Neon Postgres) ---------- */
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }
  if (!pool) {
    return res.status(503).json({ error: 'Database is required for login' });
  }
  try {
    const { rows } = await pool.query(
      'SELECT username, password_hash FROM admin_users WHERE username = $1',
      [String(username).trim()]
    );
    if (!rows.length || !verifyPassword(password, rows[0].password_hash)) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }
    res.json({ token: signToken(rows[0].username), user: rows[0].username });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not verify credentials' });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.admin.user });
});

/* ---------- Image Upload (Neon Postgres BYTEA) ---------- */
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
    await pool.query('INSERT INTO images (id, mime_type, data) VALUES ($1, $2, $3)', [id, mime, buffer]);
    res.status(201).json({ url: `/api/images/${id}`, id });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not save image to database' });
  }
});

app.get('/api/images/:id', async (req, res) => {
  if (!pool) return res.status(503).end();
  try {
    const { rows } = await pool.query('SELECT mime_type, data FROM images WHERE id = $1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Image not found' });
    res.setHeader('Content-Type', rows[0].mime_type);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(rows[0].data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not load image' });
  }
});

/* ---------- Site Content (Neon Postgres + Cache) ---------- */
app.get('/api/content', async (_req, res) => {
  const cached = getCached('content');
  if (cached) {
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
    return res.json(cached);
  }
  if (!pool) return res.json({});
  try {
    const { rows } = await pool.query('SELECT data FROM site_content WHERE id = 1');
    const data = rows.length ? rows[0].data : {};
    setCached('content', data);
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not load site content' });
  }
});

app.put('/api/content', requireAuth, async (req, res) => {
  if (!req.body || typeof req.body !== 'object') {
    return res.status(400).json({ error: 'Invalid content payload' });
  }
  if (!pool) return res.status(503).json({ error: 'Database is required to save site content' });
  try {
    const { rows } = await pool.query(
      `INSERT INTO site_content (id, data, updated_at)
       VALUES (1, $1::jsonb, now())
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
       RETURNING data`,
      [JSON.stringify(req.body)]
    );
    setCached('content', rows[0].data);
    res.json(rows[0].data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not save site content' });
  }
});

/* ---------- Products (Neon Postgres + Cache) ---------- */
const PRODUCT_COLS =
  'id, slug, category, name, price, unit, description, tags, ingredients, shelf_life, image, images, badge, is_special, is_eggless, is_customizable';

app.get('/api/products', async (_req, res) => {
  const cached = getCached('products');
  if (cached) {
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
    return res.json(cached);
  }
  if (!pool) return res.json([]);
  try {
    const { rows } = await pool.query(`SELECT ${PRODUCT_COLS} FROM products ORDER BY id`);
    const data = rows.map(mapProductRow);
    setCached('products', data);
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not load products' });
  }
});

app.post('/api/products', requireAuth, async (req, res) => {
  const p = req.body || {};
  if (!p.name || !p.category) return res.status(400).json({ error: 'Name and category are required' });
  if (!pool) return res.status(503).json({ error: 'Database is required' });
  const slug = (p.slug || p.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const images = Array.isArray(p.images) && p.images.length
    ? p.images.filter(Boolean)
    : p.image
      ? [p.image]
      : [];
  const coverImage = images[0] || '';
  try {
    const { rows } = await pool.query(
      `INSERT INTO products (slug, category, name, price, unit, description, tags, ingredients, shelf_life, image, images, badge, is_special, is_eggless, is_customizable)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING ${PRODUCT_COLS}`,
      [
        slug,
        p.category,
        p.name,
        Number(p.price) || 0,
        p.unit || '',
        p.description || '',
        Array.isArray(p.tags) ? p.tags : [],
        Array.isArray(p.ingredients) ? p.ingredients : [],
        p.shelfLife || '',
        coverImage,
        images,
        p.badge || '',
        Boolean(p.isSpecial),
        p.isEggless !== false,
        Boolean(p.isCustomizable),
      ]
    );
    clearCache('products');
    res.status(201).json(mapProductRow(rows[0]));
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'An item with this slug already exists' });
    console.error(e);
    res.status(500).json({ error: 'Could not create product' });
  }
});

app.put('/api/products/:slug', requireAuth, async (req, res) => {
  const p = req.body || {};
  if (!pool) return res.status(503).json({ error: 'Database is required' });
  const images = Array.isArray(p.images) && p.images.length
    ? p.images.filter(Boolean)
    : p.image
      ? [p.image]
      : [];
  const coverImage = images[0] || '';
  try {
    const { rows } = await pool.query(
      `UPDATE products
       SET category=$1, name=$2, price=$3, unit=$4, description=$5, tags=$6,
           ingredients=$7, shelf_life=$8, image=$9, images=$10, badge=$11,
           is_special=$12, is_eggless=$13, is_customizable=$14, updated_at=now()
       WHERE slug=$15
       RETURNING ${PRODUCT_COLS}`,
      [
        p.category,
        p.name,
        Number(p.price) || 0,
        p.unit || '',
        p.description || '',
        Array.isArray(p.tags) ? p.tags : [],
        Array.isArray(p.ingredients) ? p.ingredients : [],
        p.shelfLife || '',
        coverImage,
        images,
        p.badge || '',
        Boolean(p.isSpecial),
        p.isEggless !== false,
        Boolean(p.isCustomizable),
        req.params.slug,
      ]
    );
    if (!rows.length) return res.status(404).json({ error: 'Product not found' });
    clearCache('products');
    res.json(mapProductRow(rows[0]));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not update product' });
  }
});

app.delete('/api/products/:slug', requireAuth, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Database is required' });
  try {
    const { rowCount } = await pool.query('DELETE FROM products WHERE slug=$1', [req.params.slug]);
    if (!rowCount) return res.status(404).json({ error: 'Product not found' });
    clearCache('products');
    res.json({ deleted: req.params.slug });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not delete product' });
  }
});

const port = process.env.PORT || 4000;
if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`API ready on :${port} (${pool ? 'Neon Postgres + Cache' : 'No DB'})`);
  });
}

export default app;
