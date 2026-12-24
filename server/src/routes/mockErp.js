import { Router } from 'express';
import { z } from 'zod';
import { readonlyPool } from '../config/db.js';

/**
 * Simulated ERP REST API.
 * Strictly isolated under /mock-erp and clearly labeled SIMULATED_ERP.
 * No real external service connection or payment action exists.
 */
export const mockErpRouter = Router();

const PoIdSchema = z.string().regex(/^PO-\d{4,}$/);
const SupplierIdSchema = z.string().regex(/^SUP-\d{3,}$/);

function formatLocalDate(val) {
  if (!(val instanceof Date)) return val;
  const y = val.getFullYear();
  const m = String(val.getMonth() + 1).padStart(2, '0');
  const d = String(val.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

mockErpRouter.get('/purchase-orders', async (_req, res, next) => {
  try {
    const result = await readonlyPool.query(
      `SELECT po_id, supplier_id, supplier_name, status, expected_delivery, order_date, total_paise, currency
       FROM analytics.po_summary
       ORDER BY po_id ASC
       LIMIT 50`
    );
    res.json({
      source: 'SIMULATED_ERP',
      simulated: true,
      items: result.rows.map((r) => ({
        poId: r.po_id,
        supplierId: r.supplier_id,
        supplierName: r.supplier_name,
        status: r.status,
        orderDate: formatLocalDate(r.order_date),
        expectedDelivery: formatLocalDate(r.expected_delivery),
        totalPaise: String(r.total_paise),
        currency: r.currency,
        source: 'SIMULATED_ERP'
      }))
    });
  } catch (err) {
    next(err);
  }
});

mockErpRouter.get('/purchase-orders/:poId', async (req, res, next) => {
  try {
    const parsed = PoIdSchema.safeParse(String(req.params.poId).toUpperCase());
    if (!parsed.success) {
      return res.status(400).json({
        error: {
          code: 'INVALID_PO_ID',
          message: 'Purchase order ID must match format PO-1001.',
          requestId: req.requestId
        }
      });
    }

    const result = await readonlyPool.query(
      `SELECT po_id, supplier_id, supplier_name, status, expected_delivery, order_date, total_paise, currency
       FROM analytics.po_summary
       WHERE po_id = $1
       LIMIT 1`,
      [parsed.data]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        error: {
          code: 'PO_NOT_FOUND',
          message: `Purchase order ${parsed.data} was not found in simulated ERP.`,
          requestId: req.requestId
        }
      });
    }

    const r = result.rows[0];
    return res.json({
      poId: r.po_id,
      supplierId: r.supplier_id,
      supplierName: r.supplier_name,
      status: r.status,
      orderDate: formatLocalDate(r.order_date),
      expectedDelivery: formatLocalDate(r.expected_delivery),
      totalPaise: String(r.total_paise),
      currency: r.currency,
      source: 'SIMULATED_ERP',
      simulated: true
    });
  } catch (err) {
    next(err);
  }
});

mockErpRouter.get('/suppliers/:id', async (req, res, next) => {
  try {
    const parsed = SupplierIdSchema.safeParse(String(req.params.id).toUpperCase());
    if (!parsed.success) {
      return res.status(400).json({
        error: {
          code: 'INVALID_SUPPLIER_ID',
          message: 'Supplier ID must match format SUP-001.',
          requestId: req.requestId
        }
      });
    }

    const result = await readonlyPool.query(
      `SELECT supplier_id, supplier_name, currency, outstanding_paise
       FROM analytics.supplier_balances
       WHERE supplier_id = $1
       LIMIT 1`,
      [parsed.data]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        error: {
          code: 'SUPPLIER_NOT_FOUND',
          message: `Supplier ${parsed.data} was not found in simulated ERP.`,
          requestId: req.requestId
        }
      });
    }

    const r = result.rows[0];
    return res.json({
      supplierId: r.supplier_id,
      supplierName: r.supplier_name,
      currency: r.currency,
      outstandingPaise: String(r.outstanding_paise),
      source: 'SIMULATED_ERP',
      simulated: true
    });
  } catch (err) {
    next(err);
  }
});
