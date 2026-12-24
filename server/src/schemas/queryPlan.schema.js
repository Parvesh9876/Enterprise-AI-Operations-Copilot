import { z } from 'zod';

const MAX_PAISE = 1_000_000_000_000; // INR 10 billion upper sanity bound for demo
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const ReportNameSchema = z.enum([
  'supplier_balances',
  'overdue_invoices',
  'invoice_summary',
  'po_summary',
  'po_status_counts',
  'invoice_by_id'
]);

export const OperatorSchema = z.enum(['GT', 'GTE', 'LT', 'LTE', 'EQ']);

export const SortSchema = z.enum([
  'OUTSTANDING_DESC',
  'OUTSTANDING_ASC',
  'DUE_DATE_ASC',
  'DUE_DATE_DESC',
  'NAME_ASC',
  'TOTAL_DESC'
]);

export const QueryPlanSchema = z
  .object({
    report: ReportNameSchema,
    minimumOutstandingPaise: z.number().int().nonnegative().max(MAX_PAISE).optional(),
    operator: OperatorSchema.default('GTE'),
    status: z.enum(['OPEN', 'PARTIAL', 'PAID', 'VOID', 'PROCESSING', 'DISPATCHED', 'RECEIVED', 'CANCELLED']).optional(),
    supplierId: z.string().regex(/^SUP-\d{3,}$/).optional(),
    invoiceId: z.string().regex(/^INV-\d{3,}$/).optional(),
    asOfDate: z.string().regex(DATE_REGEX).optional(),
    sort: SortSchema.optional(),
    limit: z.number().int().min(1).max(100).default(20)
  })
  .strict();

export const ALLOWED_REPORT_METADATA = {
  supplier_balances: {
    description: 'Outstanding INR balance per supplier (OPEN and PARTIAL invoices only; PAID and VOID excluded).',
    view: 'analytics.supplier_balances'
  },
  overdue_invoices: {
    description: 'OPEN or PARTIAL invoices whose due_date is strictly before asOfDate.',
    view: 'analytics.invoice_summary'
  },
  invoice_summary: {
    description: 'All invoice records with optional status or supplier filter.',
    view: 'analytics.invoice_summary'
  },
  po_summary: {
    description: 'Purchase order records with optional status or supplier filter.',
    view: 'analytics.po_summary'
  },
  po_status_counts: {
    description: 'Aggregate count and total value of purchase orders grouped by status.',
    view: 'analytics.po_summary'
  },
  invoice_by_id: {
    description: 'Exact lookup of a single invoice by identifier (e.g. INV-001).',
    view: 'analytics.invoice_summary'
  }
};
