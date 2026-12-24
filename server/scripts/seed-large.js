import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const { Client } = pg;
const connectionString = process.env.ADMIN_DATABASE_URL || process.env.APP_DATABASE_URL;

if (!connectionString) {
  console.error('ADMIN_DATABASE_URL or APP_DATABASE_URL is required.');
  process.exit(1);
}

const SUPPLIERS = [
  ['SUP-101', 'Apex Cloud Systems', 'Cloud & SaaS'],
  ['SUP-102', 'Bharat Logistics Pvt Ltd', 'Logistics'],
  ['SUP-103', 'Crestline Hardware', 'IT Hardware'],
  ['SUP-104', 'Deccan Industrial Works', 'Industrial Components'],
  ['SUP-105', 'Emerald Facilities', 'Facilities'],
  ['SUP-106', 'FinEdge Advisory', 'Consulting'],
  ['SUP-107', 'GreenVolt Energy', 'Utilities'],
  ['SUP-108', 'Horizon Packaging', 'Packaging'],
  ['SUP-109', 'Indus Steel Traders', 'Raw Materials'],
  ['SUP-110', 'Jupiter Office Mart', 'Office Supplies'],
  ['SUP-111', 'Kaveri Freight Corp', 'Logistics'],
  ['SUP-112', 'Lumina Print & Media', 'Marketing'],
  ['SUP-113', 'Metro Security Services', 'Security'],
  ['SUP-114', 'NovaSoft Solutions', 'IT Services'],
  ['SUP-115', 'Orbit Telecom', 'Telecom'],
  ['SUP-116', 'Pinnacle Calibration', 'Testing & QA'],
  ['SUP-117', 'Quantum Data Infra', 'Cloud & SaaS'],
  ['SUP-118', 'Riverbend Catering', 'Hospitality'],
  ['SUP-119', 'Sunrise Electronics', 'Electronics'],
  ['SUP-120', 'Vertex Staffing', 'HR & Staffing']
];

const PO_STATUSES = ['PROCESSING', 'DISPATCHED', 'RECEIVED', 'CANCELLED'];

function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

// Deterministic pseudo-random generator for reproducible stress tests
function mulberry32(seed) {
  let a = seed;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261224);

async function seedLarge() {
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

    // 60 Purchase Orders (PO-2001 .. PO-2060)
    const poIds = [];
    for (let i = 0; i < 60; i += 1) {
      const poId = `PO-${2001 + i}`;
      const supplier = SUPPLIERS[i % SUPPLIERS.length][0];
      const rupees = Math.round((8500 + rand() * 440000) / 100) * 100;
      const amountPaise = rupees * 100;
      const status = i % 15 === 0 ? 'CANCELLED' : PO_STATUSES[i % 3];
      const orderDate = addDays('2026-09-01', Math.floor(rand() * 95));
      const expectedDelivery = addDays(orderDate, 10 + Math.floor(rand() * 35));

      poIds.push({ poId, supplier, amountPaise, orderDate });

      await client.query(
        `INSERT INTO purchase_orders (id, supplier_id, amount_paise, currency, status, order_date, expected_delivery)
         VALUES ($1, $2, $3, 'INR', $4, $5, $6)
         ON CONFLICT (id) DO UPDATE SET
           supplier_id = EXCLUDED.supplier_id,
           amount_paise = EXCLUDED.amount_paise,
           status = EXCLUDED.status,
           order_date = EXCLUDED.order_date,
           expected_delivery = EXCLUDED.expected_delivery`,
        [poId, supplier, amountPaise, status, orderDate, expectedDelivery]
      );
    }

    // 80 Invoices (INV-101 .. INV-180) covering OPEN, PARTIAL, PAID, VOID & overdue dates
    let openCount = 0;
    let partialCount = 0;
    let paidCount = 0;
    let voidCount = 0;

    for (let i = 0; i < 80; i += 1) {
      const invoiceId = `INV-${101 + i}`;
      const po = poIds[i % poIds.length];
      const amountPaise = po.amountPaise;
      const invoiceDate = addDays(po.orderDate, 5 + Math.floor(rand() * 15));
      const dueDate = addDays(invoiceDate, i % 3 === 0 ? 15 : 30);

      let status;
      let paidPaise = 0;
      const bucket = i % 10;
      if (bucket <= 2) {
        status = 'OPEN';
        paidPaise = 0;
        openCount += 1;
      } else if (bucket <= 4) {
        status = 'PARTIAL';
        paidPaise = Math.round((amountPaise * (0.2 + rand() * 0.5)) / 100) * 100;
        partialCount += 1;
      } else if (bucket <= 8) {
        status = 'PAID';
        paidPaise = amountPaise;
        paidCount += 1;
      } else {
        status = 'VOID';
        paidPaise = 0;
        voidCount += 1;
      }

      await client.query(
        `INSERT INTO invoices (id, supplier_id, po_id, amount_paise, paid_paise, currency, invoice_date, due_date, status)
         VALUES ($1, $2, $3, $4, $5, 'INR', $6, $7, $8)
         ON CONFLICT (id) DO UPDATE SET
           supplier_id = EXCLUDED.supplier_id,
           po_id = EXCLUDED.po_id,
           amount_paise = EXCLUDED.amount_paise,
           paid_paise = EXCLUDED.paid_paise,
           invoice_date = EXCLUDED.invoice_date,
           due_date = EXCLUDED.due_date,
           status = EXCLUDED.status`,
        [invoiceId, po.supplier, po.poId, amountPaise, paidPaise, invoiceDate, dueDate, status]
      );
    }

    await client.query('COMMIT');
    console.log(
      `Large seed complete: ${SUPPLIERS.length} suppliers (SUP-101..120), 60 POs (PO-2001..2060), 80 invoices (INV-101..180).`
    );
    console.log(
      `Invoice status breakdown: OPEN=${openCount}, PARTIAL=${partialCount}, PAID=${paidCount}, VOID=${voidCount}`
    );
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    await client.end();
  }
}

seedLarge().catch((err) => {
  console.error('Large seed failed:', err.message);
  process.exit(1);
});
