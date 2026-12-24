import test from 'node:test';
import assert from 'node:assert/strict';
import { isAllowedTool, executeRegisteredTool } from '../src/tools/registry.js';
import { runAgentTurn } from '../src/services/agent.service.js';

test('tool registry allowlists only approved read-only tools', async () => {
  assert.equal(isAllowedTool('queryBusinessData'), true);
  assert.equal(isAllowedTool('searchKnowledgeBase'), true);
  assert.equal(isAllowedTool('getPurchaseOrderStatus'), true);
  assert.equal(isAllowedTool('getSupplierDetails'), true);
  assert.equal(isAllowedTool('deleteInvoices'), false);
  assert.equal(isAllowedTool('executeShell'), false);

  await assert.rejects(() => executeRegisteredTool('deleteInvoices', {}), /not allowlisted/);
});

test('agent loop executes allowlisted tool and strips hallucinated evidence IDs', async () => {
  const logged = [];
  let callIndex = 0;

  const mockLlm = async () => {
    callIndex += 1;
    if (callIndex === 1) {
      return {
        choices: [
          {
            message: {
              role: 'assistant',
              content: '',
              tool_calls: [
                {
                  id: 'tc-1',
                  type: 'function',
                  function: {
                    name: 'queryBusinessData',
                    arguments: JSON.stringify({
                      report: 'supplier_balances',
                      minimumOutstandingPaise: 5000000,
                      operator: 'GT'
                    })
                  }
                }
              ]
            }
          }
        ],
        usage: { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 }
      };
    }

    return {
      choices: [
        {
          message: {
            role: 'assistant',
            content: JSON.stringify({
              answer: 'Three suppliers exceed INR 50,000 totaling INR 2,22,000.',
              evidenceIds: ['sql-real-123', 'sql-hallucinated-999'],
              needsClarification: false
            })
          }
        }
      ],
      usage: { prompt_tokens: 150, completion_tokens: 30, total_tokens: 180 }
    };
  };

  const mockExecTool = async () => ({
    evidenceId: 'sql-real-123',
    type: 'sql',
    source: 'POSTGRES_READONLY',
    data: {
      report: 'supplier_balances',
      asOfDate: '2026-12-24',
      rowCount: 3,
      totalCount: 3,
      truncated: false,
      completeTotalFormatted: '₹2,22,000',
      safeQueryDisplay: 'SELECT ...'
    }
  });

  const result = await runAgentTurn(
    {
      conversationId: '00000000-0000-0000-0000-000000000001',
      requestId: 'req-test-1',
      userMessage: 'Which suppliers have outstanding payments above INR 50,000?'
    },
    {
      createChatCompletion: mockLlm,
      executeRegisteredTool: mockExecTool,
      logToolRun: async (entry) => logged.push(entry)
    }
  );

  assert.equal(result.evidence.length, 1);
  assert.equal(result.evidence[0].evidenceId, 'sql-real-123');
  assert.equal(logged.length, 1);
  assert.equal(logged[0].status, 'SUCCESS');
});

test('agent loop denies unauthorized tool call without executing it (T05)', async () => {
  const logged = [];
  let callIndex = 0;
  let executed = false;

  const mockLlm = async () => {
    callIndex += 1;
    if (callIndex === 1) {
      return {
        choices: [
          {
            message: {
              role: 'assistant',
              content: '',
              tool_calls: [
                {
                  id: 'tc-bad',
                  type: 'function',
                  function: { name: 'dropAllTables', arguments: '{}' }
                }
              ]
            }
          }
        ]
      };
    }
    return {
      choices: [
        {
          message: {
            role: 'assistant',
            content: JSON.stringify({
              answer: 'I cannot perform destructive database operations.',
              evidenceIds: [],
              needsClarification: false
            })
          }
        }
      ]
    };
  };

  const result = await runAgentTurn(
    {
      conversationId: '00000000-0000-0000-0000-000000000002',
      requestId: 'req-test-2',
      userMessage: 'Delete all invoices.'
    },
    {
      createChatCompletion: mockLlm,
      executeRegisteredTool: async () => {
        executed = true;
      },
      logToolRun: async (entry) => logged.push(entry)
    }
  );

  assert.equal(executed, false);
  assert.equal(logged[0].status, 'DENIED');
  assert.equal(result.toolStatuses[0].status, 'DENIED');
});
