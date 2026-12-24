import { useState } from 'react';
import DataTable from './DataTable.jsx';
import EvidenceCard from './EvidenceCard.jsx';
import ToolRun from './ToolRun.jsx';
import { IconCopy, IconSparkles } from './Icons.jsx';

function renderInlineMarkdown(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={idx} className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] text-slate-800">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export default function Message({ message }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const evidenceMeta = message.evidence || {};
  const citations = Array.isArray(evidenceMeta) ? evidenceMeta : evidenceMeta.citations || [];
  const toolStatuses = evidenceMeta.toolStatuses || [];
  const toolResults = evidenceMeta.toolResults || [];

  const handleCopy = () => {
    navigator.clipboard?.writeText(message.content || '').catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (isUser) {
    return (
      <div className="animate-fade-in flex justify-end">
        <div className="max-w-2xl rounded-2xl rounded-tr-sm bg-gradient-to-br from-slate-900 to-slate-800 px-4 py-2.5 text-sm leading-relaxed text-white shadow-sm">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in flex items-start gap-3">
      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-teal-500 text-white shadow-sm">
        <IconSparkles className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1 max-w-3xl rounded-2xl rounded-tl-sm border border-slate-200/90 bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-900">EnterpriseFlow AI</span>
            {evidenceMeta.model && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10.5px] font-medium text-slate-600">
                {evidenceMeta.model}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <IconCopy className="h-3 w-3" />
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
          {renderInlineMarkdown(message.content)}
        </p>

        {toolResults
          .filter((tr) => tr.type === 'sql' && tr.data?.rows)
          .map((tr) => (
            <div key={tr.evidenceId} className="mt-3.5">
              <DataTable
                columns={tr.data.columns}
                rows={tr.data.rows}
                caption={`PostgreSQL (${tr.data.report}) · As of ${tr.data.asOfDate} · Total: ${tr.data.completeTotalFormatted}${tr.data.truncated ? ' (truncated)' : ''}`}
              />
            </div>
          ))}

        {toolResults
          .filter((tr) => tr.type === 'erp' && tr.data)
          .map((tr) => (
            <div
              key={tr.evidenceId}
              className="mt-3.5 overflow-hidden rounded-xl border border-amber-200 bg-amber-50/70"
            >
              <div className="flex items-center justify-between border-b border-amber-200/80 bg-amber-100/70 px-3 py-1.5 text-[11px] font-semibold text-amber-900">
                <span>Simulated ERP Response</span>
                <span className="rounded bg-amber-200/80 px-1.5 py-0.5 font-mono text-[10px]">
                  SIMULATED_ERP
                </span>
              </div>
              <pre className="overflow-x-auto p-3 text-[11.5px] text-amber-950">
                {JSON.stringify(tr.data, null, 2)}
              </pre>
            </div>
          ))}

        <EvidenceCard evidence={citations} />
        <ToolRun toolStatuses={toolStatuses} />
      </div>
    </div>
  );
}
