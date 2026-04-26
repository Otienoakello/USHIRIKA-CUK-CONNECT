/**
 * CUK CONNECT — Questions Routes
 */
const express = require('express');
const router = express.Router();
const questionsController = require('./questions.controller');
const authenticate = require('../../middleware/auth.middleware');
const validate = require('../../middleware/validate.middleware');
const { createLimiter } = require('../../middleware/rate-limiter.middleware');
const { handleUpload } = require('../../middleware/upload.middleware');
const { createQuestionSchema, updateQuestionSchema, listQuestionsQuerySchema } = require('./questions.validator');

// All routes require authentication
router.use(authenticate);

// ── Unit-scoped routes: /api/units/:unitId/questions ──
// GET  — List questions for a unit
router.get(
  '/units/:unitId/questions',
  createLimiter('read'),
  validate({ query: listQuestionsQuerySchema }),
  questionsController.listQuestions
);

// POST — Create a question in a unit (with optional file attachments)
router.post(
  '/units/:unitId/questions',
  createLimiter('write'),
  handleUpload,
  questionsController.createQuestion
);

// ── Question-specific routes: /api/questions/:questionId ──
// GET    — Get single question
router.get(
  '/questions/:questionId',
  createLimiter('read'),
  questionsController.getQuestion
);

// PATCH  — Update question (author only)
router.patch(
  '/questions/:questionId',
  createLimiter('write'),
  validate({ body: updateQuestionSchema }),
  questionsController.updateQuestion
);

// DELETE — Delete question (author or admin)
router.delete(
  '/questions/:questionId',
  createLimiter('write'),
  questionsController.deleteQuestion
);

module.exports = router;
