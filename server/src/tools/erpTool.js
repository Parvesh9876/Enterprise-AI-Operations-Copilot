import crypto from 'node:crypto';
import { z } from 'zod';
import { getPurchaseOrderFromErp, getSupplierFromErp } from '../services/erp.service.js';

export const erpPoToolDefinition = {
  type: 'function',
  function: {
    name: 'getPurchaseOrderStatus',
    description:
      'Fetch operational status and expected delivery date for a purchase order from the SIMULATED ERP API (example IDs: PO-1001 through PO-1005). Read-only.',
    parameters: {
      type: 'object',
      properties: {
        poId: {
          type: 'string',
          description: 'Purchase order ID (format PO-1001).'
        }
      },
      required: ['poId'],
      additionalProperties: false
    }
  }
};

export const erpSupplierToolDefinition = {
  type: 'function',
  function: {
    name: 'getSupplierDetails',
    description:
      'Fetch approved supplier summary fields from the SIMULATED ERP API (example IDs: SUP-001 through SUP-004). Read-only.',
    parameters: {
      type: 'object',
      properties: {
        supplierId: {
          type: 'string',
          description: 'Supplier ID (format SUP-001).'
        }
      },
      required: ['supplierId'],
      additionalProperties: false
    }
  }
};

const PoArgsSchema = z.object({ poId: z.string().regex(/^PO-\d{4,}$/) }).strict();
const SupplierArgsSchema = z.object({ supplierId: z.string().regex(/^SUP-\d{3,}$/) }).strict();

export async function runErpPoTool(args) {
  const { poId } = PoArgsSchema.parse({ poId: String(args?.poId || '').toUpperCase() });
  const data = await getPurchaseOrderFromErp(poId);
  return {
    evidenceId: `erp-po-${crypto.randomUUID().slice(0, 8)}`,
    type: 'erp',
    source: 'SIMULATED_ERP',
    data
  };
}

export async function runErpSupplierTool(args) {
  const { supplierId } = SupplierArgsSchema.parse({ supplierId: String(args?.supplierId || '').toUpperCase() });
  const data = await getSupplierFromErp(supplierId);
  return {
    evidenceId: `erp-sup-${crypto.randomUUID().slice(0, 8)}`,
    type: 'erp',
    source: 'SIMULATED_ERP',
    data
  };
}
