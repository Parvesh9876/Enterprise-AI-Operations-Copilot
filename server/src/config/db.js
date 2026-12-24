import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

export const appPool = new Pool({
  connectionString: process.env.APP_DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000
});

export const readonlyPool = new Pool({
  connectionString: process.env.READONLY_DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000
});

export async function checkDbHealth() {
  const [appRes, roRes] = await Promise.all([
    appPool.query('SELECT 1 AS ok'),
    readonlyPool.query('SELECT 1 AS ok')
  ]);
  return {
    appDb: appRes.rows[0]?.ok === 1,
    readonlyDb: roRes.rows[0]?.ok === 1
  };
}
