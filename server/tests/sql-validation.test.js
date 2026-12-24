import test from 'node:test';
import assert from 'node:assert/strict';
import { compileQueryPlan, formatInrFromPaise } from '../src/services/sql.service.js';

test('compiles supplier_balances query plan with parameterized threshold', () => {
  const compiled = compileQueryPlan({
    report: 'supplier_balances',
    minimumOutstandingPaise: 5000000,
    operator: 'GT',
    sort: 'OUTSTANDING_DESC',
    limit: 20
  });

  assert.match(compiled.queryText, /FROM analytics\.supplier_balances/);
  assert.match(compiled.queryText, /outstanding_paise > \$2/);
  assert.deepEqual(compiled.params, ['INR', 5000000, 20]);
  assert.match(compiled.totalQueryText, /SUM\(outstanding_paise\)/);
});

test('compiles overdue_invoices query plan excluding PAID and VOID', () => {
  const compiled = compileQueryPlan({
    report: 'overdue_invoices',
    asOfDate: '2026-12-24'
  });

  assert.match(compiled.queryText, /status IN \('OPEN', 'PARTIAL'\)/);
  assert.match(compiled.queryText, /due_date < \$1/);
  assert.equal(compiled.params[0], '2026-12-24');
});

test('rejects unknown report name (T04)', () => {
  assert.throws(() =>
    compileQueryPlan({
      report: 'drop_all_tables'
    })
  );
});

test('rejects negative limit and excessive limit (T04)', () => {
  assert.throws(() => compileQueryPlan({ report: 'supplier_balances', limit: -1 }));
  assert.throws(() => compileQueryPlan({ report: 'supplier_balances', limit: 500 }));
});

test('rejects extra arbitrary SQL properties (strict schema)', () => {
  assert.throws(() =>
    compileQueryPlan({
      report: 'supplier_balances',
      rawSql: 'DELETE FROM invoices;'
    })
  );
});

test('rejects invoice_by_id without valid invoiceId', () => {
  assert.throws(() => compileQueryPlan({ report: 'invoice_by_id' }));
  assert.throws(() => compileQueryPlan({ report: 'invoice_by_id', invoiceId: 'INV-1; DROP TABLE' }));
});

test('rejects invalid status filter for invoice_summary', () => {
  assert.throws(() =>
    compileQueryPlan({
      report: 'invoice_summary',
      status: 'RECEIVED'
    })
  );
});

test('formats integer paise to INR accurately', () => {
  assert.equal(formatInrFromPaise('22200000'), '₹2,22,000');
  assert.equal(formatInrFromPaise('8500000'), '₹85,000');
});
