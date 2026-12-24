import { Router } from 'express';
import { executeBusinessQuery } from '../services/sql.service.js';
import { ALLOWED_REPORT_METADATA } from '../schemas/queryPlan.schema.js';

export const dataRouter = Router();

dataRouter.get('/dictionary', (_req, res) => {
  res.json({
    currency: 'INR',
    unit: 'integer paise (1 INR = 100 paise)',
    asOfDate: process.env.DEMO_AS_OF_DATE || '2026-12-24',
    reports: ALLOWED_REPORT_METADATA
  });
});

dataRouter.get('/suppliers', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit || '50', 10) || 50, 1), 100);
    const minPaiseRaw = req.query.minOutstandingPaise;
    const plan = {
      report: 'supplier_balances',
      limit,
      sort: 'OUTSTANDING_DESC'
    };
    if (minPaiseRaw !== undefined && minPaiseRaw !== '') {
      plan.minimumOutstandingPaise = Number.parseInt(minPaiseRaw, 10);
      plan.operator = req.query.operator || 'GT';
    }
    const result = await executeBusinessQuery(plan);
    res.json(result);
  } catch (err) {
    if (err.name === 'ZodError') {
      err.statusCode = 400;
      err.message = err.issues.map((i) => i.message).join('; ');
    }
    next(err);
  }
});

dataRouter.get('/invoices', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit || '50', 10) || 50, 1), 100);
    const isOverdue = req.query.overdue === 'true';
    const plan = {
      report: isOverdue ? 'overdue_invoices' : 'invoice_summary',
      limit,
      sort: 'DUE_DATE_ASC'
    };
    if (!isOverdue && req.query.status) {
      plan.status = String(req.query.status).toUpperCase();
    }
    if (req.query.supplierId) {
      plan.supplierId = String(req.query.supplierId).toUpperCase();
    }
    if (isOverdue && req.query.asOfDate) {
      plan.asOfDate = String(req.query.asOfDate);
    }
    const result = await executeBusinessQuery(plan);
    res.json(result);
  } catch (err) {
    if (err.name === 'ZodError') {
      err.statusCode = 400;
      err.message = err.issues.map((i) => i.message).join('; ');
    }
    next(err);
  }
});

dataRouter.get('/purchase-orders', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit || '50', 10) || 50, 1), 100);
    const plan = {
      report: 'po_summary',
      limit,
      sort: 'DUE_DATE_ASC'
    };
    if (req.query.status) {
      plan.status = String(req.query.status).toUpperCase();
    }
    if (req.query.supplierId) {
      plan.supplierId = String(req.query.supplierId).toUpperCase();
    }
    const result = await executeBusinessQuery(plan);
    res.json(result);
  } catch (err) {
    if (err.name === 'ZodError') {
      err.statusCode = 400;
      err.message = err.issues.map((i) => i.message).join('; ');
    }
    next(err);
  }
});
