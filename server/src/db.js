import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const pooledUrl = process.env.DATABASE_URL;
const directUrl = process.env.DATABASE_URL_UNPOOLED || pooledUrl;

// Pooled connection for normal application traffic (PgBouncer)
export const pool = pooledUrl
  ? new pg.Pool({
      connectionString: pooledUrl,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      keepAlive: true,
    })
  : null;

// Direct (unpooled) connection for schema migrations and seeding
export function createDirectPool() {
  return directUrl ? new pg.Pool({ connectionString: directUrl }) : null;
}
