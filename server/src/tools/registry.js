import { sqlToolDefinition, runSqlTool } from './sqlTool.js';
import { ragToolDefinition, runRagTool } from './ragTool.js';
import {
  erpPoToolDefinition,
  runErpPoTool,
  erpSupplierToolDefinition,
  runErpSupplierTool
} from './erpTool.js';

export const TOOL_DEFINITIONS = [
  sqlToolDefinition,
  ragToolDefinition,
  erpPoToolDefinition,
  erpSupplierToolDefinition
];

const TOOL_HANDLERS = {
  queryBusinessData: runSqlTool,
  searchKnowledgeBase: runRagTool,
  getPurchaseOrderStatus: runErpPoTool,
  getSupplierDetails: runErpSupplierTool
};

export function isAllowedTool(name) {
  return Object.prototype.hasOwnProperty.call(TOOL_HANDLERS, name);
}

export async function executeRegisteredTool(name, args, context = {}) {
  if (!isAllowedTool(name)) {
    const err = new Error(`Tool "${name}" is not allowlisted.`);
    err.statusCode = 403;
    err.code = 'TOOL_NOT_ALLOWED';
    throw err;
  }
  return TOOL_HANDLERS[name](args, context);
}
