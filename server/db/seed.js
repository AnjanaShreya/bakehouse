import fs from 'node:fs';
import { createDirectPool } from '../src/db.js';

const directPool = createDirectPool();
if (!directPool) {
  throw new Error('Set DATABASE_URL_UNPOOLED (or DATABASE_URL) in .env.local or server/.env first');
}

const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');

try {
  await directPool.query(read('./schema.sql'));

  const products = JSON.parse(read('../data/products.json'));
  const cols = [
    'slug',
    'category',
    'name',
    'price',
    'unit',
    'description',
    'tags',
    'ingredients',
    'shelf_life',
    'image',
    'badge',
    'is_special',
    'is_eggless',
    'is_customizable',
  ];

  for (const p of products) {
    await directPool.query(
      `INSERT INTO products (${cols.join(',')})
       VALUES (${cols.map((_, i) => '$' + (i + 1)).join(',')})
       ON CONFLICT (slug) DO NOTHING`,
      [
        p.slug,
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
      ]
    );
  }

  const content = JSON.parse(read('../data/content.json'));
  await directPool.query(
    `INSERT INTO site_content (id, data)
     VALUES (1, $1::jsonb)
     ON CONFLICT (id) DO NOTHING`,
    [JSON.stringify(content)]
  );

  console.log(`Seeded ${products.length} products and site_content on Neon Postgres.`);
} finally {
  await directPool.end();
}
