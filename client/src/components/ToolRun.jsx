import { useState } from 'react';

export default function ToolRun({ toolStatuses = [] }) {
  const [open, setOpen] = useState(false);
  if (!toolStatuses.length) return null;

  return (
    <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
      >
        <span>Agent activity ({toolStatuses.length} tool call{toolStatuses.length === 1 ? '' : 's'})</span>
        <span className="text-slate-500">{open ? 'Hide' : 'Show'}</span>
      </button>

      {open && (
        <div className="divide-y divide-slate-200 border-t border-slate-200 px-3 py-1">
          {toolStatuses.map((run, idx) => (
            <div key={`${run.toolName}-${idx}`} className="py-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-medium text-slate-900">{run.toolName}</span>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      run.status === 'SUCCESS'
                        ? 'bg-emerald-100 text-emerald-800'
                        : run.status === 'DENIED'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {run.status}
                  </span>
                  <span className="text-slate-500">{run.durationMs ?? 0} ms</span>
                </div>
              </div>
              {run.error && <p className="mt-1 text-rose-700">{run.error}</p>}
              {run.summary && (
                <pre className="mt-1 overflow-x-auto text-[11px] text-slate-600">
                  {JSON.stringify(run.summary)}
                </pre>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
