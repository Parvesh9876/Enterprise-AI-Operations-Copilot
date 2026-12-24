import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const { Client } = pg;
const connectionString = process.env.ADMIN_DATABASE_URL || process.env.APP_DATABASE_URL;

if (!connectionString) {
  console.error('ADMIN_DATABASE_URL or APP_DATABASE_URL is required to seed.');
  process.exit(1);
}

const SUPPLIERS = [
  ['SUP-001', 'ABC Technologies', 'IT Services'],
  ['SUP-002', 'Global Supplies', 'Office & Hardware'],
  ['SUP-003', 'XYZ Industries', 'Industrial Components'],
  ['SUP-004', 'Demo Stationery', 'Stationery']
];

const PURCHASE_ORDERS = [
  ['PO-1001', 'SUP-001', 10000000, 'INR', 'RECEIVED', '2026-11-10', '2026-12-18'],
  ['PO-1002', 'SUP-002', 7200000, 'INR', 'PROCESSING', '2026-11-20', '2026-12-28'],
  ['PO-1003', 'SUP-003', 6500000, 'INR', 'RECEIVED', '2026-11-05', '2026-12-12'],
  ['PO-1004', 'SUP-004', 3000000, 'INR', 'DISPATCHED', '2026-11-25', '2026-12-30'],
  ['PO-1005', 'SUP-001', 4000000, 'INR', 'RECEIVED', '2026-11-01', '2026-12-08']
];

const INVOICES = [
  ['INV-001', 'SUP-001', 'PO-1001', 10000000, 1500000, 'INR', '2026-11-20', '2026-12-20', 'PARTIAL'],
  ['INV-002', 'SUP-002', 'PO-1002', 7200000, 0, 'INR', '2026-11-28', '2026-12-28', 'OPEN'],
  ['INV-003', 'SUP-003', 'PO-1003', 6500000, 0, 'INR', '2026-11-15', '2026-12-15', 'OPEN'],
  ['INV-004', 'SUP-004', 'PO-1004', 3000000, 0, 'INR', '2026-11-30', '2026-12-30', 'OPEN'],
  ['INV-005', 'SUP-001', 'PO-1005', 4000000, 4000000, 'INR', '2026-11-10', '2026-12-10', 'PAID']
];

async function seed() {
  const client = new Client({ connectionString });
  await client.connect();

  try {
    await client.query('BEGIN');

    for (const row of SUPPLIERS) {
      await client.query(
        `INSERT INTO suppliers (id, name, category)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category`,
        row
      );
    }

    for (const row of PURCHASE_ORDERS) {
      await client.query(
        `INSERT INTO purchase_orders (id, supplier_id, amount_paise, currency, status, order_date, expected_delivery)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE SET
           supplier_id = EXCLUDED.supplier_id,
           amount_paise = EXCLUDED.amount_paise,
           status = EXCLUDED.status,
           order_date = EXCLUDED.order_date,
           expected_delivery = EXCLUDED.expected_delivery`,
        row
      );
    }

    for (const row of INVOICES) {
      await client.query(
        `INSERT INTO invoices (id, supplier_id, po_id, amount_paise, paid_paise, currency, invoice_date, due_date, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO UPDATE SET
           supplier_id = EXCLUDED.supplier_id,
           po_id = EXCLUDED.po_id,
           amount_paise = EXCLUDED.amount_paise,
           paid_paise = EXCLUDED.paid_paise,
           invoice_date = EXCLUDED.invoice_date,
           due_date = EXCLUDED.due_date,
           status = EXCLUDED.status`,
        row
      );
    }

    await client.query('COMMIT');
    console.log(
      `Seed complete: ${SUPPLIERS.length} suppliers, ${PURCHASE_ORDERS.length} purchase orders, ${INVOICES.length} invoices.`
    );
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    await client.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
