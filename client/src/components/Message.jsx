import DataTable from './DataTable.jsx';
import EvidenceCard from './EvidenceCard.jsx';
import ToolRun from './ToolRun.jsx';

export default function Message({ message }) {
  const isUser = message.role === 'user';
  const evidenceMeta = message.evidence || {};
  const citations = Array.isArray(evidenceMeta) ? evidenceMeta : evidenceMeta.citations || [];
  const toolStatuses = evidenceMeta.toolStatuses || [];
  const toolResults = evidenceMeta.toolResults || [];

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-2xl rounded-2xl rounded-tr-sm bg-slate-900 px-4 py-2.5 text-sm text-white">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div className="w-full max-w-3xl rounded-2xl rounded-tl-sm border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-1 flex items-center gap-2 text-xs font-medium text-slate-500">
          <span className="text-blue-700">EnterpriseFlow AI</span>
          {evidenceMeta.model && <span>· {evidenceMeta.model}</span>}
        </div>

        <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">{message.content}</p>

        {toolResults
          .filter((tr) => tr.type === 'sql' && tr.data?.rows)
          .map((tr) => (
            <div key={tr.evidenceId} className="mt-3">
              <DataTable
                columns={tr.data.columns}
                rows={tr.data.rows}
                caption={`PostgreSQL read-only (${tr.data.report}) · As of ${tr.data.asOfDate} · Complete total: ${tr.data.completeTotalFormatted}${tr.data.truncated ? ' (truncated)' : ''}`}
              />
            </div>
          ))}

        {toolResults
          .filter((tr) => tr.type === 'erp' && tr.data)
          .map((tr) => (
            <div
              key={tr.evidenceId}
              className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950"
            >
              <div className="font-semibold">Simulated ERP Response (SIMULATED_ERP)</div>
              <pre className="mt-1 overflow-x-auto text-[11px]">{JSON.stringify(tr.data, null, 2)}</pre>
            </div>
          ))}

        <EvidenceCard evidence={citations} />
        <ToolRun toolStatuses={toolStatuses} />
      </div>
    </div>
  );
}
