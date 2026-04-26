/**
 * CUK CONNECT — Answers Validators (Zod Schemas)
 */
const { z } = require('zod');

const createAnswerSchema = z.object({
  body: z.string().trim().min(10, 'Answer must be at least 10 characters').max(10000, 'Answer max 10,000 chars'),
});

const updateAnswerSchema = z.object({
  body: z.string().trim().min(10, 'Answer must be at least 10 characters').max(10000, 'Answer max 10,000 chars'),
  editSummary: z.string().trim().max(200, 'Edit summary max 200 chars').optional().default(''),
});

module.exports = { createAnswerSchema, updateAnswerSchema };
