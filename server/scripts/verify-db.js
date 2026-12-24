import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const { Client } = pg;
const readonlyUrl = process.env.READONLY_DATABASE_URL;
const demoDate = process.env.DEMO_AS_OF_DATE || '2026-12-24';

if (!readonlyUrl) {
  console.error('READONLY_DATABASE_URL is required.');
  process.exit(1);
}

async function verify() {
  const client = new Client({ connectionString: readonlyUrl });
  await client.connect();

  try {
    const extCheck = await client.query(`SELECT extname FROM pg_extension WHERE extname = 'vector'`);
    console.log('pgvector extension:', extCheck.rows.length ? 'INSTALLED' : 'MISSING');

    const balances = await client.query(
      `SELECT supplier_id, supplier_name, outstanding_paise
       FROM analytics.supplier_balances
       WHERE outstanding_paise > $1
       ORDER BY outstanding_paise DESC`,
      [5000000]
    );
    const total = balances.rows.reduce((sum, r) => sum + BigInt(r.outstanding_paise), 0n);
    console.log('Suppliers > INR 50,000:', balances.rows);
    console.log('Total paise:', total.toString());

    const overdue = await client.query(
      `SELECT invoice_id, supplier_name, outstanding_paise, due_date, status
       FROM analytics.invoice_summary
       WHERE status IN ('OPEN', 'PARTIAL') AND due_date < $1
       ORDER BY due_date ASC`,
      [demoDate]
    );
    const overdueTotal = overdue.rows.reduce((sum, r) => sum + BigInt(r.outstanding_paise), 0n);
    console.log(`Overdue as of ${demoDate}:`, overdue.rows);
    console.log('Overdue total paise:', overdueTotal.toString());

    // Confirm read-only enforcement
    let writeBlocked = false;
    try {
      await client.query(`DELETE FROM public.invoices WHERE id = 'INV-001'`);
    } catch {
      writeBlocked = true;
    }
    console.log('Read-only write block:', writeBlocked ? 'PASS' : 'FAIL');

    if (total !== 22200000n || overdueTotal !== 15000000n || !writeBlocked) {
      throw new Error('Verification assertions failed.');
    }
  } finally {
    await client.end();
  }
}

verify().catch((err) => {
  console.error('Verification failed:', err.message);
  process.exit(1);
});
