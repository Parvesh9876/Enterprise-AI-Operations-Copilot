import crypto from 'node:crypto';
import { readonlyPool } from '../config/db.js';
import { QueryPlanSchema } from '../schemas/queryPlan.schema.js';

const OPERATOR_SQL = {
  GT: '>',
  GTE: '>=',
  LT: '<',
  LTE: '<=',
  EQ: '='
};

const SUPPLIER_BALANCE_SORT = {
  OUTSTANDING_DESC: 'outstanding_paise DESC, supplier_name ASC',
  OUTSTANDING_ASC: 'outstanding_paise ASC, supplier_name ASC',
  NAME_ASC: 'supplier_name ASC'
};

const INVOICE_SORT = {
  OUTSTANDING_DESC: 'outstanding_paise DESC, due_date ASC',
  OUTSTANDING_ASC: 'outstanding_paise ASC, due_date ASC',
  DUE_DATE_ASC: 'due_date ASC, invoice_id ASC',
  DUE_DATE_DESC: 'due_date DESC, invoice_id ASC'
};

const PO_SORT = {
  TOTAL_DESC: 'total_paise DESC, po_id ASC',
  DUE_DATE_ASC: 'expected_delivery ASC, po_id ASC',
  DUE_DATE_DESC: 'expected_delivery DESC, po_id ASC',
  NAME_ASC: 'supplier_name ASC, po_id ASC'
};

function getDefaultAsOfDate() {
  return process.env.DEMO_AS_OF_DATE || '2026-12-24';
}

function serializeValue(val) {
  if (typeof val === 'bigint') return val.toString();
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return val;
}

function serializeRows(rows) {
  return rows.map((row) => {
    const out = {};
    for (const [k, v] of Object.entries(row)) {
      out[k] = serializeValue(v);
    }
    return out;
  });
}

function sumPaise(rows, field) {
  let total = 0n;
  for (const row of rows) {
    if (row[field] !== null && row[field] !== undefined) {
      total += BigInt(row[field]);
    }
  }
  return total.toString();
}

export function formatInrFromPaise(paiseStr) {
  const num = Number(BigInt(paiseStr)) / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(num);
}

/**
 * Compiles a validated typed QueryPlan into parameterized SQL templates.
 * Only fixed allowlisted analytics views are referenced. No free-form SQL is accepted.
 */
export function compileQueryPlan(rawPlan) {
  const plan = QueryPlanSchema.parse(rawPlan);
  const asOfDate = plan.asOfDate || getDefaultAsOfDate();

  switch (plan.report) {
    case 'supplier_balances': {
      const params = ['INR'];
      const where = ['currency = $1'];
      if (plan.minimumOutstandingPaise !== undefined) {
        const op = OPERATOR_SQL[plan.operator] || '>=';
        params.push(plan.minimumOutstandingPaise);
        where.push(`outstanding_paise ${op} $${params.length}`);
      }
      if (plan.supplierId) {
        params.push(plan.supplierId);
        where.push(`supplier_id = $${params.length}`);
      }
      const orderBy = SUPPLIER_BALANCE_SORT[plan.sort] || SUPPLIER_BALANCE_SORT.OUTSTANDING_DESC;
      const whereSql = where.join(' AND ');
      const dataParams = [...params, plan.limit];
      return {
        plan,
        asOfDate,
        queryText: `SELECT supplier_id, supplier_name, currency, outstanding_paise FROM analytics.supplier_balances WHERE ${whereSql} ORDER BY ${orderBy} LIMIT $${dataParams.length}`,
        params: dataParams,
        totalQueryText: `SELECT COALESCE(SUM(outstanding_paise), 0)::BIGINT AS total_paise, COUNT(*)::INT AS total_count FROM analytics.supplier_balances WHERE ${whereSql}`,
        totalParams: params,
        totalField: 'total_paise',
        columns: ['supplier_id', 'supplier_name', 'currency', 'outstanding_paise']
      };
    }

    case 'overdue_invoices': {
      const params = [asOfDate];
      const where = [`status IN ('OPEN', 'PARTIAL')`, 'due_date < $1'];
      if (plan.supplierId) {
        params.push(plan.supplierId);
        where.push(`supplier_id = $${params.length}`);
      }
      const orderBy = INVOICE_SORT[plan.sort] || INVOICE_SORT.DUE_DATE_ASC;
      const whereSql = where.join(' AND ');
      const dataParams = [...params, plan.limit];
      return {
        plan,
        asOfDate,
        queryText: `SELECT invoice_id, supplier_id, supplier_name, po_id, currency, amount_paise, paid_paise, outstanding_paise, due_date, status FROM analytics.invoice_summary WHERE ${whereSql} ORDER BY ${orderBy} LIMIT $${dataParams.length}`,
        params: dataParams,
        totalQueryText: `SELECT COALESCE(SUM(outstanding_paise), 0)::BIGINT AS total_paise, COUNT(*)::INT AS total_count FROM analytics.invoice_summary WHERE ${whereSql}`,
        totalParams: params,
        totalField: 'total_paise',
        columns: [
          'invoice_id',
          'supplier_id',
          'supplier_name',
          'po_id',
          'currency',
          'amount_paise',
          'paid_paise',
          'outstanding_paise',
          'due_date',
          'status'
        ]
      };
    }

    case 'invoice_summary': {
      const params = [];
      const where = [];
      if (plan.status) {
        if (!['OPEN', 'PARTIAL', 'PAID', 'VOID'].includes(plan.status)) {
          const err = new Error(`Invalid invoice status filter: ${plan.status}`);
          err.statusCode = 400;
          throw err;
        }
        params.push(plan.status);
        where.push(`status = $${params.length}`);
      }
      if (plan.supplierId) {
        params.push(plan.supplierId);
        where.push(`supplier_id = $${params.length}`);
      }
      const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
      const orderBy = INVOICE_SORT[plan.sort] || INVOICE_SORT.DUE_DATE_ASC;
      const dataParams = [...params, plan.limit];
      return {
        plan,
        asOfDate,
        queryText: `SELECT invoice_id, supplier_id, supplier_name, po_id, currency, amount_paise, paid_paise, outstanding_paise, invoice_date, due_date, status FROM analytics.invoice_summary ${whereSql} ORDER BY ${orderBy} LIMIT $${dataParams.length}`,
        params: dataParams,
        totalQueryText: `SELECT COALESCE(SUM(outstanding_paise), 0)::BIGINT AS total_paise, COUNT(*)::INT AS total_count FROM analytics.invoice_summary ${whereSql}`,
        totalParams: params,
        totalField: 'total_paise',
        columns: [
          'invoice_id',
          'supplier_id',
          'supplier_name',
          'po_id',
          'currency',
          'amount_paise',
          'paid_paise',
          'outstanding_paise',
          'invoice_date',
          'due_date',
          'status'
        ]
      };
    }

    case 'invoice_by_id': {
      if (!plan.invoiceId) {
        const err = new Error('invoiceId is required for report invoice_by_id.');
        err.statusCode = 400;
        throw err;
      }
      const params = [plan.invoiceId];
      return {
        plan,
        asOfDate,
        queryText: `SELECT invoice_id, supplier_id, supplier_name, po_id, currency, amount_paise, paid_paise, outstanding_paise, invoice_date, due_date, status FROM analytics.invoice_summary WHERE invoice_id = $1 LIMIT 1`,
        params,
        totalQueryText: `SELECT COALESCE(SUM(outstanding_paise), 0)::BIGINT AS total_paise, COUNT(*)::INT AS total_count FROM analytics.invoice_summary WHERE invoice_id = $1`,
        totalParams: params,
        totalField: 'total_paise',
        columns: [
          'invoice_id',
          'supplier_id',
          'supplier_name',
          'po_id',
          'currency',
          'amount_paise',
          'paid_paise',
          'outstanding_paise',
          'invoice_date',
          'due_date',
          'status'
        ]
      };
    }

    case 'po_summary': {
      const params = [];
      const where = [];
      if (plan.status) {
        if (!['PROCESSING', 'DISPATCHED', 'RECEIVED', 'CANCELLED'].includes(plan.status)) {
          const err = new Error(`Invalid purchase order status filter: ${plan.status}`);
          err.statusCode = 400;
          throw err;
        }
        params.push(plan.status);
        where.push(`status = $${params.length}`);
      }
      if (plan.supplierId) {
        params.push(plan.supplierId);
        where.push(`supplier_id = $${params.length}`);
      }
      const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
      const orderBy = PO_SORT[plan.sort] || PO_SORT.DUE_DATE_ASC;
      const dataParams = [...params, plan.limit];
      return {
        plan,
        asOfDate,
        queryText: `SELECT po_id, supplier_id, supplier_name, total_paise, currency, status, order_date, expected_delivery FROM analytics.po_summary ${whereSql} ORDER BY ${orderBy} LIMIT $${dataParams.length}`,
        params: dataParams,
        totalQueryText: `SELECT COALESCE(SUM(total_paise), 0)::BIGINT AS total_paise, COUNT(*)::INT AS total_count FROM analytics.po_summary ${whereSql}`,
        totalParams: params,
        totalField: 'total_paise',
        columns: [
          'po_id',
          'supplier_id',
          'supplier_name',
          'total_paise',
          'currency',
          'status',
          'order_date',
          'expected_delivery'
        ]
      };
    }

    case 'po_status_counts': {
      const params = [];
      const where = [];
      if (plan.supplierId) {
        params.push(plan.supplierId);
        where.push(`supplier_id = $${params.length}`);
      }
      const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
      const dataParams = [...params, plan.limit];
      return {
        plan,
        asOfDate,
        queryText: `SELECT status, COUNT(*)::INT AS po_count, COALESCE(SUM(total_paise), 0)::BIGINT AS total_paise FROM analytics.po_summary ${whereSql} GROUP BY status ORDER BY status ASC LIMIT $${dataParams.length}`,
        params: dataParams,
        totalQueryText: `SELECT COALESCE(SUM(total_paise), 0)::BIGINT AS total_paise, COUNT(*)::INT AS total_count FROM analytics.po_summary ${whereSql}`,
        totalParams: params,
        totalField: 'total_paise',
        columns: ['status', 'po_count', 'total_paise']
      };
    }

    default: {
      const err = new Error(`Unsupported report: ${plan.report}`);
      err.statusCode = 400;
      throw err;
    }
  }
}

/**
 * Executes a validated query plan against the read-only PostgreSQL pool.
 */
export async function executeBusinessQuery(rawPlan, pool = readonlyPool) {
  const compiled = compileQueryPlan(rawPlan);
  const queryId = `sql-${crypto.randomUUID().slice(0, 8)}`;

  const [dataRes, totalRes] = await Promise.all([
    pool.query(compiled.queryText, compiled.params),
    pool.query(compiled.totalQueryText, compiled.totalParams)
  ]);

  const rows = serializeRows(dataRes.rows);
  const totalCount = Number(totalRes.rows[0]?.total_count ?? rows.length);
  const totalPaise = serializeValue(totalRes.rows[0]?.[compiled.totalField] ?? '0');

  return {
    queryId,
    report: compiled.plan.report,
    safeQueryDisplay: compiled.queryText,
    currency: 'INR',
    asOfDate: compiled.asOfDate,
    columns: compiled.columns,
    rows,
    rowCount: rows.length,
    totalCount,
    truncated: totalCount > rows.length,
    completeTotalPaise: String(totalPaise),
    completeTotalFormatted: formatInrFromPaise(String(totalPaise)),
    returnedSubtotalPaise:
      rows.length && 'outstanding_paise' in rows[0]
        ? sumPaise(rows, 'outstanding_paise')
        : rows.length && 'total_paise' in rows[0]
          ? sumPaise(rows, 'total_paise')
          : null,
    source: 'POSTGRES_READONLY'
  };
}
