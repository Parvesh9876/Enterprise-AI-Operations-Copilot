import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import DataTable from '../components/DataTable.jsx';
import { IconSearch } from '../components/Icons.jsx';

export default function DataExplorer() {
  const [tab, setTab] = useState('suppliers');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [filter, setFilter] = useState('');
  const [data, setData] = useState(null);
  const [kpis, setKpis] = useState({ suppliers: null, overdue: null, pos: null });
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([
      api.getSuppliers({ limit: 100 }),
      api.getInvoices({ overdue: 'true', limit: 100 }),
      api.getPurchaseOrders({ limit: 100 })
    ])
      .then(([s, o, p]) => setKpis({ suppliers: s, overdue: o, pos: p }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setError(null);
    const load = async () => {
      try {
        if (tab === 'suppliers') setData(await api.getSuppliers({ limit: 100 }));
        else if (tab === 'invoices')
          setData(await api.getInvoices({ limit: 100, ...(overdueOnly ? { overdue: 'true' } : {}) }));
        else setData(await api.getPurchaseOrders({ limit: 100 }));
      } catch (err) {
        setError(err.message);
      }
    };
    load();
  }, [tab, overdueOnly]);

  const filteredRows = (data?.rows || []).filter((row) => {
    if (!filter.trim()) return true;
    const needle = filter.toLowerCase();
    return Object.values(row).some((v) => String(v ?? '').toLowerCase().includes(needle));
  });

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-6">
      {/* Live KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total Outstanding (INR)</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
            {kpis.suppliers?.completeTotalFormatted || '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Active Suppliers</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-blue-700">
            {kpis.suppliers?.totalCount ?? '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Overdue Invoices (2026-12-24)</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-rose-700">
            {kpis.overdue ? `${kpis.overdue.totalCount} · ${kpis.overdue.completeTotalFormatted}` : '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total Purchase Orders</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
            {kpis.pos?.totalCount ?? '—'}
          </p>
        </div>
      </div>

      {/* Controls bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          {[
            { id: 'suppliers', label: 'Supplier Balances' },
            { id: 'invoices', label: 'Invoices' },
            { id: 'pos', label: 'Purchase Orders' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-1 min-w-[180px] items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5">
          <IconSearch className="h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter rows..."
            className="w-full text-xs focus:outline-none"
          />
        </div>

        {tab === 'invoices' && (
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-800">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => setOverdueOnly(e.target.checked)}
              className="rounded border-rose-300 accent-rose-600"
            />
            Overdue only
          </label>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {data && (
        <DataTable
          columns={data.columns}
          rows={filteredRows}
          caption={`${data.report} · Complete total: ${data.completeTotalFormatted} · As of ${data.asOfDate}`}
        />
      )}
    </div>
  );
}
