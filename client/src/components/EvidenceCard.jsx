import { useState } from 'react';
import { IconBook, IconBox, IconDatabase } from './Icons.jsx';

export default function EvidenceCard({ evidence = [] }) {
  const [selected, setSelected] = useState(null);

  if (!evidence.length) return null;

  return (
    <div className="mt-3.5 border-t border-slate-100 pt-3">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        Verified Sources ({evidence.length})
      </p>
      <div className="flex flex-wrap gap-2">
        {evidence.map((item) => {
          const isDoc = item.type === 'document';
          const isErp = item.type === 'erp';
          const isActive = selected?.evidenceId === item.evidenceId;

          const label = isDoc
            ? `${item.documentTitle}${item.section ? ` · ${item.section}` : ''}`
            : isErp
              ? `Simulated ERP · ${item.poId || item.supplierId || item.evidenceId}`
              : `SQL · ${item.report} (${item.rowCount})`;

          const colorClass = isDoc
            ? isActive
              ? 'border-teal-500 bg-teal-600 text-white shadow-sm'
              : 'border-teal-200 bg-teal-50/80 text-teal-800 hover:border-teal-300 hover:bg-teal-100'
            : isErp
              ? isActive
                ? 'border-amber-500 bg-amber-600 text-white shadow-sm'
                : 'border-amber-200 bg-amber-50/80 text-amber-800 hover:border-amber-300 hover:bg-amber-100'
              : isActive
                ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
                : 'border-blue-200 bg-blue-50/80 text-blue-800 hover:border-blue-300 hover:bg-blue-100';

          return (
            <button
              key={item.evidenceId}
              type="button"
              onClick={() => setSelected(isActive ? null : item)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${colorClass}`}
            >
              {isDoc ? (
                <IconBook className="h-3 w-3 shrink-0" />
              ) : isErp ? (
                <IconBox className="h-3 w-3 shrink-0" />
              ) : (
                <IconDatabase className="h-3 w-3 shrink-0" />
              )}
              <span className="max-w-[260px] truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="animate-fade-in mt-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 shadow-inner">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-900">
              {selected.type === 'document'
                ? `${selected.documentTitle}${selected.section ? ` — ${selected.section}` : ''}`
                : selected.type === 'erp'
                  ? `Simulated ERP Record (${selected.source})`
                  : `Read-only SQL Evidence (${selected.report})`}
            </span>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-500 hover:bg-slate-200 hover:text-slate-800"
            >
              Close
            </button>
          </div>
          {selected.type === 'document' && (
            <>
              <p className="mt-2 whitespace-pre-wrap rounded-lg border border-slate-200/80 bg-white p-2.5 leading-relaxed text-slate-800">
                {selected.excerpt}
              </p>
              {selected.similarity != null && (
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[11px] text-slate-500">Cosine similarity</span>
                  <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-teal-600"
                      style={{ width: `${Math.min(Math.max(selected.similarity * 100, 4), 100)}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-teal-700">
                    {selected.similarity}
                  </span>
                </div>
              )}
            </>
          )}
          {selected.type === 'sql' && (
            <div className="mt-2 space-y-2">
              <div className="flex flex-wrap gap-3 text-[11px] text-slate-600">
                <span>As of: <strong>{selected.asOfDate}</strong></span>
                <span>Total: <strong>{selected.completeTotalFormatted}</strong></span>
              </div>
              <code className="block overflow-x-auto rounded-lg bg-slate-950 px-3 py-2 text-[11px] text-emerald-300">
                {selected.safeQueryDisplay}
              </code>
            </div>
          )}
          {selected.type === 'erp' && (
            <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-3 text-[11px] text-amber-200">
              {JSON.stringify(selected, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
