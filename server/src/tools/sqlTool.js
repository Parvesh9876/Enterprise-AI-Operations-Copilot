import { QueryPlanSchema, ALLOWED_REPORT_METADATA } from '../schemas/queryPlan.schema.js';
import { executeBusinessQuery } from '../services/sql.service.js';

export const sqlToolDefinition = {
  type: 'function',
  function: {
    name: 'queryBusinessData',
    description:
      'Execute a safe read-only structured business query against allowlisted INR analytics views (supplier_balances, overdue_invoices, invoice_summary, po_summary, po_status_counts, invoice_by_id). Amounts are integer paise (1 INR = 100 paise; INR 50,000 = 5000000). Never accepts arbitrary SQL or write operations.',
    parameters: {
      type: 'object',
      properties: {
        report: {
          type: 'string',
          enum: Object.keys(ALLOWED_REPORT_METADATA),
          description: 'Allowlisted business report name.'
        },
        minimumOutstandingPaise: {
          type: 'integer',
          description: 'Threshold in integer paise for supplier_balances (e.g. 5000000 for INR 50,000).'
        },
        operator: {
          type: 'string',
          enum: ['GT', 'GTE', 'LT', 'LTE', 'EQ'],
          description: 'Comparison operator for minimumOutstandingPaise.'
        },
        status: {
          type: 'string',
          enum: ['OPEN', 'PARTIAL', 'PAID', 'VOID', 'PROCESSING', 'DISPATCHED', 'RECEIVED', 'CANCELLED'],
          description: 'Optional status filter.'
        },
        supplierId: {
          type: 'string',
          description: 'Optional supplier ID (e.g. SUP-001).'
        },
        invoiceId: {
          type: 'string',
          description: 'Invoice ID required when report is invoice_by_id (e.g. INV-001).'
        },
        asOfDate: {
          type: 'string',
          description: 'YYYY-MM-DD date for overdue_invoices (defaults to demo date 2026-12-24).'
        },
        sort: {
          type: 'string',
          enum: ['OUTSTANDING_DESC', 'OUTSTANDING_ASC', 'DUE_DATE_ASC', 'DUE_DATE_DESC', 'NAME_ASC', 'TOTAL_DESC']
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 100,
          default: 20
        }
      },
      required: ['report'],
      additionalProperties: false
    }
  }
};

export async function runSqlTool(args) {
  const validated = QueryPlanSchema.parse(args);
  const result = await executeBusinessQuery(validated);
  return {
    evidenceId: result.queryId,
    type: 'sql',
    source: 'POSTGRES_READONLY',
    data: result
  };
}
