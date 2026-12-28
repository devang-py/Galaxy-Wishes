import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';
import { env } from './env.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function initDb() {
  env.requireDatabaseUrl();
  const schemaPath = resolve(__dirname, 'schema.sql');
  const sql = await readFile(schemaPath, 'utf-8');
  await pool.query(sql);
  console.log('[db] Schema applied successfully.');
  await pool.end();
}

initDb().catch((err) => {
  console.error('[db] Failed to apply schema:', err);
  process.exit(1);
});
