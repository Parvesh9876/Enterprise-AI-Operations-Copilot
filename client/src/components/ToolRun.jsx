import { useState } from 'react';
import { IconActivity, IconChevron } from './Icons.jsx';

export default function ToolRun({ toolStatuses = [] }) {
  const [open, setOpen] = useState(false);
  if (!toolStatuses.length) return null;

  const totalMs = toolStatuses.reduce((sum, r) => sum + (r.durationMs || 0), 0);

  return (
    <div className="mt-2.5 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
      >
        <span className="inline-flex items-center gap-2">
          <IconActivity className="h-3.5 w-3.5 text-blue-600" />
          <span>
            Agent activity · <strong>{toolStatuses.length}</strong> tool call{toolStatuses.length === 1 ? '' : 's'}
          </span>
          <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 ring-1 ring-slate-200">
            {totalMs} ms
          </span>
        </span>
        <IconChevron open={open} />
      </button>

      {open && (
        <div className="divide-y divide-slate-200 border-t border-slate-200 bg-white px-3 py-1">
          {toolStatuses.map((run, idx) => (
            <div key={`${run.toolName}-${idx}`} className="py-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-semibold text-slate-900">{run.toolName}</span>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${
                      run.status === 'SUCCESS'
                        ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                        : run.status === 'DENIED'
                          ? 'bg-amber-50 text-amber-700 ring-amber-200'
                          : 'bg-rose-50 text-rose-700 ring-rose-200'
                    }`}
                  >
                    {run.status}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">{run.durationMs ?? 0} ms</span>
                </div>
              </div>
              {run.error && <p className="mt-1 text-rose-700">{run.error}</p>}
              {run.summary && (
                <pre className="mt-1.5 overflow-x-auto rounded-md bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600 ring-1 ring-slate-100">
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
