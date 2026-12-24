import { useEffect, useState } from 'react';
import { api, formatInrFromPaise } from '../lib/api.js';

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

  const handleLookup = async (e) => {
    e.preventDefault();
    setError(null);
    setLookupResult(null);
    try {
      const res = await api.getErpPurchaseOrder(lookupId.trim());
      setLookupResult(res);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">ERP Sandbox</h1>
          <p className="text-sm text-slate-600">
            Local mock REST API simulating enterprise purchase order tracking. No real external system is connected.
          </p>
        </div>
        <span className="rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
          SIMULATED ERP
        </span>
      </div>

      <form onSubmit={handleLookup} className="flex gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <input
          type="text"
          value={lookupId}
          onChange={(e) => setLookupId(e.target.value)}
          placeholder="PO-1001"
          className="w-48 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        />
        <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
          GET /mock-erp/purchase-orders/:id
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {lookupResult && (
        <pre className="overflow-x-auto rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          {JSON.stringify(lookupResult, null, 2)}
        </pre>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">PO ID</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">Supplier</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">Status</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">Expected Delivery</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">Amount</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((po) => (
              <tr key={po.poId} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono font-medium text-slate-900">{po.poId}</td>
                <td className="px-4 py-3 text-slate-700">{po.supplierName}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">
                    {po.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-700">{po.expectedDelivery}</td>
                <td className="px-4 py-3 text-slate-700">{formatInrFromPaise(po.totalPaise)}</td>
                <td className="px-4 py-3 text-xs font-medium text-amber-800">{po.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
