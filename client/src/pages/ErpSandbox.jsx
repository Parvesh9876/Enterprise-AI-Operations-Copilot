import { useEffect, useState } from 'react';
import { api, formatInrFromPaise } from '../lib/api.js';
import { IconSearch } from '../components/Icons.jsx';

const STATUS_BADGE = {
  RECEIVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  DISPATCHED: 'bg-sky-50 text-sky-700 ring-sky-200',
  PROCESSING: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  CANCELLED: 'bg-rose-50 text-rose-700 ring-rose-200'
};

export default function ErpSandbox() {
  const [items, setItems] = useState([]);
  const [lookupId, setLookupId] = useState('PO-1001');
  const [lookupResult, setLookupResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .listErpPurchaseOrders()
      .then((d) => setItems(d.items || []))
      .catch((err) => setError(err.message));
  }, []);

  const runLookup = async (poId) => {
    setError(null);
    setLookupResult(null);
    try {
      const res = await api.getErpPurchaseOrder(poId.trim());
      setLookupResult(res);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLookup = (e) => {
    e.preventDefault();
    runLookup(lookupId);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
            Simulated Integration
          </p>
          <p className="mt-0.5 text-sm text-amber-950">
            All responses come from local isolated <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">/mock-erp</code> endpoints — no external system or payment action is connected.
          </p>
        </div>
        <span className="rounded-full bg-amber-200 px-3 py-1 font-mono text-xs font-bold text-amber-950">
          SIMULATED_ERP
        </span>
      </div>

      <form
        onSubmit={handleLookup}
        className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row"
      >
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-slate-300 px-3 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">
          <IconSearch className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value)}
            placeholder="PO-1001"
            className="w-full py-2 font-mono text-sm focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
        >
          GET /mock-erp/purchase-orders/:id
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {lookupResult && (
        <div className="animate-fade-in overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 text-xs text-slate-400">
            <span className="font-mono">200 OK · /mock-erp/purchase-orders/{lookupResult.poId}</span>
            <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
              {lookupResult.source}
            </span>
          </div>
          <pre className="overflow-x-auto p-4 text-xs text-emerald-300">
            {JSON.stringify(lookupResult, null, 2)}
          </pre>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50/80">
              <tr>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">PO ID</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Supplier</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Status</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Expected Delivery</th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">Amount</th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((po) => (
                <tr key={po.poId} className="transition hover:bg-amber-50/30">
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold text-slate-900">{po.poId}</td>
                  <td className="px-4 py-2.5 text-[13px] text-slate-700">{po.supplierName}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                        STATUS_BADGE[po.status] || 'bg-slate-100 text-slate-700 ring-slate-200'
                      }`}
                    >
                      {po.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-600">{po.expectedDelivery}</td>
                  <td className="px-4 py-2.5 text-right font-medium tabular-nums text-slate-900">
                    {formatInrFromPaise(po.totalPaise)}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setLookupId(po.poId);
                        runLookup(po.poId);
                      }}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-900 hover:text-white"
                    >
                      Query
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
