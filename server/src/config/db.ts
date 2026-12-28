import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.databaseUrl || undefined,
  ssl: env.databaseUrl.includes('neon.tech') || env.isProduction
    ? { rejectUnauthorized: true }
    : undefined,
});

pool.on('error', (err) => {
  console.error('[db] Unexpected idle client error:', err.message);
});

export async function testDbConnection(): Promise<boolean> {
  if (!env.databaseUrl) {
    console.warn('[db] DATABASE_URL is not set. Database queries will fail until configured.');
    return false;
  }

  try {
    const result = await pool.query('SELECT NOW() AS now');
    console.log(`[db] Connected to PostgreSQL (${result.rows[0].now.toISOString()})`);
    return true;
  } catch (err) {
    console.error('[db] Connection failed:', err instanceof Error ? err.message : err);
    return false;
  }
}

export async function closePool(): Promise<void> {
  await pool.end();
}
