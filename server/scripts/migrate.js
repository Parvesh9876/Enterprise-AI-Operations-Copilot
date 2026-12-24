import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const { Client } = pg;

const adminUrl = process.env.ADMIN_DATABASE_URL;
const embeddingDimension = Number.parseInt(process.env.EMBEDDING_DIMENSION || '384', 10);

if (!adminUrl) {
  console.error('ADMIN_DATABASE_URL is required to run migrations.');
  process.exit(1);
}
if (!Number.isInteger(embeddingDimension) || embeddingDimension <= 0) {
  console.error('EMBEDDING_DIMENSION must be a positive integer.');
  process.exit(1);
}

async function runMigrations() {
  const client = new Client({ connectionString: adminUrl });
  await client.connect();

  try {
    const migrationsDir = path.resolve(__dirname, '../migrations');
    const files = (await fs.readdir(migrationsDir))
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const filePath = path.join(migrationsDir, file);
      let sql = await fs.readFile(filePath, 'utf8');
      sql = sql.replaceAll('{{EMBEDDING_DIMENSION}}', String(embeddingDimension));
      console.log(`Applying migration: ${file}`);
      await client.query(sql);
    }

    console.log(`Migrations complete (EMBEDDING_DIMENSION=${embeddingDimension}).`);
  } finally {
    await client.end();
  }
}

runMigrations().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
