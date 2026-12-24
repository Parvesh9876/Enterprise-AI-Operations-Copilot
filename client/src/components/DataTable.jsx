import { formatInrFromPaise } from '../lib/api.js';

const STATUS_STYLES = {
  OPEN: 'bg-blue-50 text-blue-700 ring-blue-200',
  PARTIAL: 'bg-amber-50 text-amber-700 ring-amber-200',
  PAID: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  VOID: 'bg-slate-100 text-slate-600 ring-slate-200',
  RECEIVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  DISPATCHED: 'bg-sky-50 text-sky-700 ring-sky-200',
  PROCESSING: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  CANCELLED: 'bg-rose-50 text-rose-700 ring-rose-200'
};

function formatCell(col, value) {
  if (value === null || value === undefined) return '—';
  if (col.endsWith('_paise')) return formatInrFromPaise(value);
  return String(value);
}

function formatHeader(col) {
  return col
    .replace(/_paise$/, ' (INR)')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function DataTable({ columns = [], rows = [], caption, emptyMessage = 'No matching records.' }) {
  if (!rows.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  const cols = columns.length ? columns : Object.keys(rows[0]);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
      {caption && (
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-4 py-2.5 text-xs font-medium text-slate-600">
          <span>{caption}</span>
          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-200">
            {rows.length} row{rows.length === 1 ? '' : 's'}
          </span>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50/70">
            <tr>
              {cols.map((col) => {
                const isNumeric = col.endsWith('_paise') || col.endsWith('_count');
                return (
                  <th
                    key={col}
                    className={`whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 ${
                      isNumeric ? 'text-right' : 'text-left'
                    }`}
                  >
                    {formatHeader(col)}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, idx) => (
              <tr
                key={row.invoice_id || row.po_id || row.supplier_id || row.status || idx}
                className="transition-colors hover:bg-blue-50/35"
              >
                {cols.map((col) => {
                  const isNumeric = col.endsWith('_paise') || col.endsWith('_count');
                  const isId = col.endsWith('_id');
                  const val = row[col];
                  return (
                    <td
                      key={col}
                      className={`whitespace-nowrap px-4 py-2.5 text-[13px] ${
                        isNumeric
                          ? 'text-right font-medium tabular-nums text-slate-900'
                          : isId
                            ? 'font-mono text-xs font-medium text-slate-700'
                            : 'text-slate-800'
                      }`}
                    >
                      {col === 'status' ? (
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                            STATUS_STYLES[String(val)] || 'bg-slate-100 text-slate-700 ring-slate-200'
                          }`}
                        >
                          {String(val)}
                        </span>
                      ) : (
                        formatCell(col, val)
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
