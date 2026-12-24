async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: options.body instanceof FormData ? undefined : { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Request failed with HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    err.code = data?.error?.code;
    throw err;
  }
  return data;
}

export function formatInrFromPaise(paise) {
  if (paise === null || paise === undefined || paise === '') return '—';
  try {
    const num = Number(BigInt(String(paise))) / 100;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(num);
  } catch {
    return String(paise);
  }
}

export const api = {
  health: () => request('/api/health'),

  // Conversations & chat
  listConversations: () => request('/api/conversations'),
  createConversation: (title) =>
    request('/api/conversations', { method: 'POST', body: JSON.stringify(title ? { title } : {}) }),
  getMessages: (id) => request(`/api/conversations/${encodeURIComponent(id)}/messages`),
  sendMessage: (id, message, clientRequestId) =>
    request(`/api/conversations/${encodeURIComponent(id)}/chat`, {
      method: 'POST',
      body: JSON.stringify({ message, clientRequestId })
    }),
  deleteConversation: (id) => request(`/api/conversations/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Knowledge Base
  listDocuments: () => request('/api/documents'),
  getDocument: (id) => request(`/api/documents/${encodeURIComponent(id)}`),
  getChunk: (docId, chunkId) =>
    request(`/api/documents/${encodeURIComponent(docId)}/chunks/${encodeURIComponent(chunkId)}`),
  uploadDocument: (file, title) => {
    const form = new FormData();
    form.append('file', file);
    if (title) form.append('title', title);
    return request('/api/documents', { method: 'POST', body: form });
  },
  deleteDocument: (id) => request(`/api/documents/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  searchDocuments: (question, topK = 4) =>
    request('/api/documents/search', {
      method: 'POST',
      body: JSON.stringify({ question, topK })
    }),

  // Data Explorer (read-only)
  getDictionary: () => request('/api/data/dictionary'),
  getSuppliers: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/data/suppliers${qs ? `?${qs}` : ''}`);
  },
  getInvoices: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/data/invoices${qs ? `?${qs}` : ''}`);
  },
  getPurchaseOrders: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/data/purchase-orders${qs ? `?${qs}` : ''}`);
  },

  // Simulated ERP
  listErpPurchaseOrders: () => request('/mock-erp/purchase-orders'),
  getErpPurchaseOrder: (poId) => request(`/mock-erp/purchase-orders/${encodeURIComponent(poId)}`),
  getErpSupplier: (supplierId) => request(`/mock-erp/suppliers/${encodeURIComponent(supplierId)}`),

  // Activity logs
  listActivity: (limit = 50) => request(`/api/activity?limit=${encodeURIComponent(limit)}`)
};
