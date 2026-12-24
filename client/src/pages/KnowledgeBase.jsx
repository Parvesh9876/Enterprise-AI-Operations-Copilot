import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export default function KnowledgeBase() {
  const [documents, setDocuments] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [uploading, setUploading] = useState(false);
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

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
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
      e.target.value = '';
    }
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

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Knowledge Base</h1>
          <p className="text-sm text-slate-600">
            Upload TXT or text-based PDF policy documents (max 5 MB). Stored in pgvector with real embeddings.
          </p>
        </div>
        <label className="cursor-pointer rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
          {uploading ? 'Ingesting...' : 'Upload TXT / PDF'}
          <input type="file" accept=".txt,.pdf,text/plain,application/pdf" onChange={handleUpload} className="hidden" disabled={uploading} />
        </label>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Semantic search box */}
      <form onSubmit={handleSearch} className="flex gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Test semantic retrieval (e.g. What is the supplier payment period?)..."
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Search Vectors
        </button>
      </form>

      {searchResult && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm">
          <p className="font-medium text-teal-900">{searchResult.message}</p>
          <div className="mt-3 space-y-2">
            {(searchResult.results || []).map((r) => (
              <div key={r.evidenceId} className="rounded-lg border border-teal-200 bg-white p-3 text-xs">
                <div className="flex items-center justify-between font-medium text-slate-900">
                  <span>{r.documentTitle}{r.section ? ` — ${r.section}` : ''}</span>
                  <span className="text-teal-700">Similarity: {r.similarity}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-slate-700">{r.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Document table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">Document</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">Type</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">Status</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">Chunks</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">Model</th>
              <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {documents.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                  No documents uploaded yet. Upload samples/finance-policy.txt and samples/inventory-policy.txt.
                </td>
              </tr>
            )}
            {documents.map((doc) => (
              <tr key={doc.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-900">{doc.title}</td>
                <td className="px-4 py-3 text-slate-600">{doc.content_type}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      doc.status === 'READY'
                        ? 'bg-emerald-100 text-emerald-800'
                        : doc.status === 'FAILED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {doc.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-700">{doc.chunk_count}</td>
                <td className="px-4 py-3 text-xs text-slate-500">{doc.embedding_model}</td>
                <td className="space-x-2 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => handleInspect(doc.id)}
                    className="text-xs font-medium text-blue-700 hover:underline"
                  >
                    View Chunks
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(doc.id)}
                    className="text-xs font-medium text-rose-700 hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedDoc && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Chunks: {selectedDoc.title}</h2>
            <button type="button" onClick={() => setSelectedDoc(null)} className="text-xs text-slate-500 hover:text-slate-800">
              Close
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {(selectedDoc.chunks || []).map((chunk) => (
              <div key={chunk.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                <p className="font-semibold text-slate-800">
                  Chunk #{chunk.chunk_index}{chunk.section_label ? ` · ${chunk.section_label}` : ''}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-slate-700">{chunk.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
