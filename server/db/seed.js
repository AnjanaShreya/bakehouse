import crypto from 'node:crypto';
import fs from 'node:fs';
import { createDirectPool } from '../src/db.js';

const directPool = createDirectPool();
if (!directPool) {
  throw new Error('Set DATABASE_URL_UNPOOLED (or DATABASE_URL) in server/.env first');
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');

try {
  await directPool.query(read('./schema.sql'));

  const adminUser = process.env.ADMIN_USER;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminUser && adminPassword) {
    const hash = hashPassword(adminPassword);
    await directPool.query(
      `INSERT INTO admin_users (username, password_hash, updated_at)
       VALUES ($1, $2, now())
       ON CONFLICT (username)
       DO UPDATE SET password_hash = EXCLUDED.password_hash, updated_at = now()`,
      [adminUser, hash]
    );
    console.log(`Schema synced and hashed admin user "${adminUser}" saved to Neon Postgres.`);
  } else {
    console.log('Schema synced on Neon Postgres. (Set ADMIN_USER and ADMIN_PASSWORD in server/.env to upsert admin credentials.)');
  }
} finally {
  await directPool.end();
}
