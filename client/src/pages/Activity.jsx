import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export default function Activity() {
  const [runs, setRuns] = useState([]);
  const [error, setError] = useState(null);

  const load = () => {
    setError(null);
    api
      .listActivity(50)
      .then((d) => setRuns(d.runs || []))
      .catch((err) => setError(err.message));
  };

  useEffect(load, []);

  return (
    <div className="space-y-5 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Agent Activity Logs</h1>
          <p className="text-sm text-slate-600">
            Sanitized record of tool executions, statuses, and latency. Secrets and raw prompts are never logged.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">Time</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">Tool</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">Status</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">Duration</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">Request ID</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {runs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                  No tool runs recorded yet.
                </td>
              </tr>
            )}
            {runs.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-xs text-slate-600">
                  {new Date(r.created_at).toLocaleString()}
                </td>
                <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900">{r.tool_name}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      r.status === 'SUCCESS'
                        ? 'bg-emerald-100 text-emerald-800'
                        : r.status === 'DENIED'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {r.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-700">{r.duration_ms} ms</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-500">{r.request_id?.slice(0, 12)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
