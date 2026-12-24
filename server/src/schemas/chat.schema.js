import { z } from 'zod';

export const CreateConversationSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional()
  })
  .strict();

export const ChatMessageSchema = z
  .object({
    message: z.string().trim().min(1).max(2000),
    clientRequestId: z.string().trim().min(1).max(100).optional()
  })
  .strict();

export const FinalAnswerSchema = z.object({
  answer: z.string().min(1),
  evidenceIds: z.array(z.string()).default([]),
  needsClarification: z.boolean().default(false)
});
