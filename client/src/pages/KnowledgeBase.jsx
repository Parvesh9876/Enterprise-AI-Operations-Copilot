import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { IconBook, IconSearch, IconTrash, IconUpload } from '../components/Icons.jsx';

export default function KnowledgeBase() {
  const [documents, setDocuments] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [error, setError] = useState(null);

  const loadDocs = async () => {
    try {
      const data = await api.listDocuments();
      setDocuments(data.documents || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const ingestFile = async (file) => {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      await api.uploadDocument(file, file.name);
      await loadDocs();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleUpload = (e) => {
    const file = e.target.files?.[0];
    ingestFile(file);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    ingestFile(file);
  };

  const handleInspect = async (id) => {
    setError(null);
    try {
      const data = await api.getDocument(id);
      setSelectedDoc(data.document);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    setError(null);
    try {
      await api.deleteDocument(id);
      if (selectedDoc?.id === id) setSelectedDoc(null);
      await loadDocs();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setError(null);
    try {
      const data = await api.searchDocuments(searchQuery.trim(), 4);
      setSearchResult(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const readyCount = documents.filter((d) => d.status === 'READY').length;
  const totalChunks = documents.reduce((sum, d) => sum + (Number(d.chunk_count) || 0), 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Documents</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{documents.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Ready for RAG</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">{readyCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Indexed Chunks</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-blue-700">{totalChunks}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Embedding Model</p>
          <p className="mt-2 truncate font-mono text-xs font-semibold text-slate-800">
            all-MiniLM-L6-v2 (384d)
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Drag & drop upload zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
          dragOver
            ? 'border-blue-500 bg-blue-50'
            : 'border-slate-300 bg-white hover:border-slate-400'
        }`}
      >
        <div className="rounded-xl bg-slate-100 p-3 text-slate-600">
          <IconUpload className="h-5 w-5" />
        </div>
        <p className="mt-3 text-sm font-semibold text-slate-900">
          {uploading ? 'Chunking, embedding & indexing...' : 'Drop a TXT or text-based PDF here'}
        </p>
        <p className="mt-1 text-xs text-slate-500">Max 5 MB · SHA-256 duplicate protection · Stored in pgvector</p>
        <label className="mt-4 cursor-pointer rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700">
          {uploading ? 'Processing...' : 'Browse File'}
          <input
            type="file"
            accept=".txt,.pdf,text/plain,application/pdf"
            onChange={handleUpload}
            className="hidden"
            disabled={uploading}
          />
        </label>
      </div>

      {/* Vector search tester */}
      <form
        onSubmit={handleSearch}
        className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row"
      >
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-slate-300 px-3 focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-500/20">
          <IconSearch className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Test semantic retrieval (e.g. What is the supplier payment period?)..."
            className="w-full py-2 text-sm focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-teal-700 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-teal-800"
        >
          Search Vectors
        </button>
      </form>

      {searchResult && (
        <div className="animate-fade-in rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-sm">
          <p className="font-semibold text-teal-900">{searchResult.message}</p>
          <div className="mt-3 space-y-2.5">
            {(searchResult.results || []).map((r) => (
              <div key={r.evidenceId} className="rounded-xl border border-teal-200/80 bg-white p-3.5 text-xs shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                    <IconBook className="h-3.5 w-3.5 text-teal-600" />
                    {r.documentTitle}
                    {r.section ? ` — ${r.section}` : ''}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-teal-600"
                        style={{ width: `${Math.min(Math.max(r.similarity * 100, 4), 100)}%` }}
                      />
                    </div>
                    <span className="font-mono font-semibold text-teal-700">{r.similarity}</span>
                  </div>
                </div>
                <p className="mt-2 whitespace-pre-wrap leading-relaxed text-slate-700">{r.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Document table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50/80">
              <tr>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Document</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Type</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Status</th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">Chunks</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Model</th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {documents.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                    No documents uploaded yet. Drag and drop files from <code>samples/</code> above.
                  </td>
                </tr>
              )}
              {documents.map((doc) => (
                <tr key={doc.id} className="transition hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{doc.title}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{doc.content_type}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                        doc.status === 'READY'
                          ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                          : doc.status === 'FAILED'
                            ? 'bg-rose-50 text-rose-700 ring-rose-200'
                            : 'bg-amber-50 text-amber-700 ring-amber-200'
                      }`}
                    >
                      {doc.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-800">{doc.chunk_count}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-500">{doc.embedding_model}</td>
                  <td className="space-x-2 px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleInspect(doc.id)}
                      className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
                    >
                      Chunks
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(doc.id)}
                      className="inline-flex items-center rounded-lg bg-rose-50 p-1.5 text-rose-700 transition hover:bg-rose-100"
                      title="Delete document"
                    >
                      <IconTrash className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedDoc && (
        <div className="animate-fade-in rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Extracted Chunks · {selectedDoc.title} ({selectedDoc.chunks?.length || 0})
            </h2>
            <button
              type="button"
              onClick={() => setSelectedDoc(null)}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              Close
            </button>
          </div>
          <div className="mt-4 space-y-2.5">
            {(selectedDoc.chunks || []).map((chunk) => (
              <div key={chunk.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                    #{chunk.chunk_index}
                  </span>
                  {chunk.section_label && (
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 ring-1 ring-inset ring-teal-200">
                      {chunk.section_label}
                    </span>
                  )}
                </div>
                <p className="mt-2 whitespace-pre-wrap leading-relaxed text-slate-700">{chunk.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
