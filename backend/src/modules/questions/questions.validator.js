/**
 * CUK CONNECT — Questions Validators (Zod Schemas)
 */

const { z } = require('zod');

/** POST /api/units/:unitId/questions */
const createQuestionSchema = z.object({
  title: z.string().trim().min(10, 'Title must be at least 10 characters').max(300, 'Title max 300 chars'),
  body: z.string().trim().min(20, 'Body must be at least 20 characters').max(10000, 'Body max 10,000 chars'),
  tags: z.array(z.string().trim().toLowerCase().max(30)).max(5, 'Maximum 5 tags').optional().default([]),
});

/** PATCH /api/questions/:questionId */
const updateQuestionSchema = z.object({
  title: z.string().trim().min(10).max(300).optional(),
  body: z.string().trim().min(20).max(10000).optional(),
  tags: z.array(z.string().trim().toLowerCase().max(30)).max(5).optional(),
});

/** Query params for listing questions */
const listQuestionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().optional(),
  filter: z.enum(['all', 'unanswered', 'endorsed', 'my_questions']).default('all'),
  sortBy: z.enum(['newest', 'oldest', 'most_answers']).default('newest'),
});

module.exports = { createQuestionSchema, updateQuestionSchema, listQuestionsQuerySchema };
