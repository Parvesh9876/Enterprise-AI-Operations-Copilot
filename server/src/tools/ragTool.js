import { z } from 'zod';
import { searchKnowledgeBase } from '../services/retrieval.service.js';

export const ragToolDefinition = {
  type: 'function',
  function: {
    name: 'searchKnowledgeBase',
    description:
      'Semantically search uploaded company policy documents (TXT/PDF) stored in pgvector. Use this for policy rules, payment terms, discrepancy handling, PO status definitions, and operational guidelines.',
    parameters: {
      type: 'object',
      properties: {
        question: {
          type: 'string',
          description: 'Natural-language search query for the policy knowledge base.'
        },
        topK: {
          type: 'integer',
          minimum: 1,
          maximum: 8,
          default: 4,
          description: 'Number of top matching passages to retrieve.'
        }
      },
      required: ['question'],
      additionalProperties: false
    }
  }
};

const RagArgsSchema = z
  .object({
    question: z.string().min(2).max(500),
    topK: z.number().int().min(1).max(8).default(4)
  })
  .strict();

export async function runRagTool(args, context = {}) {
  const validated = RagArgsSchema.parse(args);
  const result = await searchKnowledgeBase({
    question: validated.question,
    topK: validated.topK,
    ownerId: context.ownerId || 'demo-user'
  });

  return {
    type: 'rag',
    source: 'PGVECTOR_RAG',
    data: result,
    citations: result.citations
  };
}
