import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import DataTable from '../components/DataTable.jsx';

export default function DataExplorer() {
  const [tab, setTab] = useState('suppliers');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setError(null);
    const load = async () => {
      try {
        if (tab === 'suppliers') setData(await api.getSuppliers());
        else if (tab === 'invoices') setData(await api.getInvoices(overdueOnly ? { overdue: 'true' } : {}));
        else setData(await api.getPurchaseOrders());
      } catch (err) {
        setError(err.message);
      }
    };
    load();
  }, [tab, overdueOnly]);

  return (
    <div className="space-y-5 p-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Data Explorer</h1>
        <p className="text-sm text-slate-600">
          Read-only PostgreSQL analytics views (demo synthetic dataset, integer paise converted to INR).
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'suppliers', label: 'Supplier Balances' },
          { id: 'invoices', label: 'Invoices' },
          { id: 'pos', label: 'Purchase Orders' }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
              tab === t.id ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}

        {tab === 'invoices' && (
          <label className="ml-auto flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => setOverdueOnly(e.target.checked)}
              className="rounded border-slate-300"
            />
            Overdue only (as of 2026-12-24)
          </label>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {data && (
        <DataTable
          columns={data.columns}
          rows={data.rows}
          caption={`${data.report} · ${data.rowCount} row(s) · Complete total: ${data.completeTotalFormatted} · As of ${data.asOfDate}`}
        />
      )}
    </div>
  );
}
