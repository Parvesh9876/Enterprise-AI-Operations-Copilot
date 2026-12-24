import { formatInrFromPaise } from '../lib/api.js';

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
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  const cols = columns.length ? columns : Object.keys(rows[0]);

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      {caption && (
        <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
          {caption}
        </div>
      )}
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50">
          <tr>
            {cols.map((col) => (
              <th
                key={col}
                className="whitespace-nowrap px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                {formatHeader(col)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, idx) => (
            <tr key={row.invoice_id || row.po_id || row.supplier_id || row.status || idx} className="hover:bg-slate-50">
              {cols.map((col) => (
                <td key={col} className="whitespace-nowrap px-3 py-2 text-slate-800">
                  {col === 'status' ? (
                    <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {String(row[col])}
                    </span>
                  ) : (
                    formatCell(col, row[col])
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
