import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { IconRefresh } from '../components/Icons.jsx';

export default function Activity() {
  const [runs, setRuns] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [error, setError] = useState(null);

  const load = () => {
    setError(null);
    api
      .listActivity(100)
      .then((d) => setRuns(d.runs || []))
      .catch((err) => setError(err.message));
  };

  useEffect(load, []);

  const filtered = runs.filter((r) => statusFilter === 'ALL' || r.status === statusFilter);
  const successCount = runs.filter((r) => r.status === 'SUCCESS').length;
  const successRate = runs.length ? Math.round((successCount / runs.length) * 100) : 0;
  const avgMs = runs.length
    ? Math.round(runs.reduce((s, r) => s + (r.duration_ms || 0), 0) / runs.length)
    : 0;
  const flaggedCount = runs.filter((r) => r.status !== 'SUCCESS').length;

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total Tool Runs</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{runs.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Success Rate</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">{successRate}%</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Avg Latency</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-blue-700">{avgMs} ms</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Denied / Errors</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-amber-700">{flaggedCount}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          {['ALL', 'SUCCESS', 'DENIED', 'ERROR', 'TIMEOUT'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                statusFilter === s ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          <IconRefresh className="h-3.5 w-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50/80">
              <tr>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Time</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Tool</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Status</th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">Duration</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Request ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                    No matching tool runs recorded yet.
                  </td>
                </tr>
              )}
              {filtered.map((r) => (
                <tr key={r.id} className="transition hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-600">
                    {new Date(r.created_at).toLocaleString()}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs font-semibold text-slate-900">
                    {r.tool_name}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                        r.status === 'SUCCESS'
                          ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                          : r.status === 'DENIED'
                            ? 'bg-amber-50 text-amber-700 ring-amber-200'
                            : 'bg-rose-50 text-rose-700 ring-rose-200'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono text-xs text-slate-700">
                    {r.duration_ms} ms
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-slate-500">
                    {r.request_id?.slice(0, 12)}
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
