import { z } from 'zod';

const ErpPurchaseOrderSchema = z.object({
  poId: z.string(),
  supplierId: z.string(),
  supplierName: z.string().optional(),
  status: z.enum(['PROCESSING', 'DISPATCHED', 'RECEIVED', 'CANCELLED']),
  orderDate: z.string().optional(),
  expectedDelivery: z.string(),
  totalPaise: z.string().optional(),
  currency: z.string().optional(),
  source: z.literal('SIMULATED_ERP'),
  simulated: z.boolean().optional()
});

const ErpSupplierSchema = z.object({
  supplierId: z.string(),
  supplierName: z.string(),
  currency: z.string(),
  outstandingPaise: z.string(),
  source: z.literal('SIMULATED_ERP'),
  simulated: z.boolean().optional()
});

const DEFAULT_TIMEOUT_MS = 3000;

function getErpBaseUrl() {
  const port = process.env.PORT || '5000';
  return (process.env.ERP_BASE_URL || `http://localhost:${port}/mock-erp`).replace(/\/+$/, '');
}

async function fetchErpJson(path, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const url = `${getErpBaseUrl()}${path}`;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });

    if (res.status === 404) {
      return { found: false, status: 404, url };
    }
    if (!res.ok) {
      const err = new Error(`Simulated ERP returned HTTP ${res.status}.`);
      err.statusCode = 502;
      err.code = 'ERP_BAD_RESPONSE';
      throw err;
    }

    const data = await res.json();
    return { found: true, status: res.status, data };
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error(`Simulated ERP request timed out after ${timeoutMs}ms.`);
      timeoutErr.statusCode = 504;
      timeoutErr.code = 'ERP_TIMEOUT';
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function getPurchaseOrderFromErp(poId, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const normalized = z.string().regex(/^PO-\d{4,}$/).parse(String(poId).toUpperCase());
  const resp = await fetchErpJson(`/purchase-orders/${encodeURIComponent(normalized)}`, timeoutMs);
  if (!resp.found) {
    return {
      found: false,
      poId: normalized,
      source: 'SIMULATED_ERP',
      message: `Purchase order ${normalized} was not found in simulated ERP.`
    };
  }
  const validated = ErpPurchaseOrderSchema.parse(resp.data);
  return { found: true, ...validated };
}

export async function getSupplierFromErp(supplierId, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const normalized = z.string().regex(/^SUP-\d{3,}$/).parse(String(supplierId).toUpperCase());
  const resp = await fetchErpJson(`/suppliers/${encodeURIComponent(normalized)}`, timeoutMs);
  if (!resp.found) {
    return {
      found: false,
      supplierId: normalized,
      source: 'SIMULATED_ERP',
      message: `Supplier ${normalized} was not found in simulated ERP.`
    };
  }
  const validated = ErpSupplierSchema.parse(resp.data);
  return { found: true, ...validated };
}
