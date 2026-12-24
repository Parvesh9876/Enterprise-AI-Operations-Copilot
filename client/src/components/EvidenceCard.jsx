import { useState } from 'react';

export default function EvidenceCard({ evidence = [] }) {
  const [selected, setSelected] = useState(null);

  if (!evidence.length) return null;

  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        {evidence.map((item) => {
          const isDoc = item.type === 'document';
          const isErp = item.type === 'erp';
          const label = isDoc
            ? `${item.documentTitle}${item.section ? ` — ${item.section}` : ''}`
            : isErp
              ? `Simulated ERP: ${item.poId || item.supplierId || item.evidenceId}`
              : `SQL: ${item.report} (${item.rowCount} rows)`;

          const colorClass = isDoc
            ? 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
            : isErp
              ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
              : 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100';

          return (
            <button
              key={item.evidenceId}
              type="button"
              onClick={() => setSelected(selected?.evidenceId === item.evidenceId ? null : item)}
              className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${colorClass}`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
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
              className="text-slate-500 hover:text-slate-800"
            >
              Close
            </button>
          </div>
          {selected.type === 'document' && (
            <>
              <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-slate-800">{selected.excerpt}</p>
              {selected.similarity != null && (
                <p className="mt-1 text-slate-500">Cosine similarity: {selected.similarity}</p>
              )}
            </>
          )}
          {selected.type === 'sql' && (
            <div className="mt-1.5 space-y-1">
              <p>As-of date: {selected.asOfDate} · Total: {selected.completeTotalFormatted}</p>
              <code className="block overflow-x-auto rounded bg-slate-900 px-2 py-1.5 text-[11px] text-slate-100">
                {selected.safeQueryDisplay}
              </code>
            </div>
          )}
          {selected.type === 'erp' && (
            <pre className="mt-1.5 overflow-x-auto text-[11px] text-slate-700">
              {JSON.stringify(selected, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
