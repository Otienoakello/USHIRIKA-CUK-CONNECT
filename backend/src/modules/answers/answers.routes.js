/**
 * CUK CONNECT — Answers Routes
 */
const express = require('express');
const router = express.Router();
const answersController = require('./answers.controller');
const authenticate = require('../../middleware/auth.middleware');
const requireRole = require('../../middleware/role.middleware');
const validate = require('../../middleware/validate.middleware');
const { createLimiter } = require('../../middleware/rate-limiter.middleware');
const { createAnswerSchema, updateAnswerSchema } = require('./answers.validator');

// All routes require authentication
router.use(authenticate);

// ── Question-scoped: /api/questions/:questionId/answers ──
router.get('/questions/:questionId/answers', createLimiter('read'), answersController.listAnswers);
router.post('/questions/:questionId/answers', createLimiter('write'), validate({ body: createAnswerSchema }), answersController.createAnswer);

// ── Answer-specific: /api/answers/:answerId ──
router.patch('/answers/:answerId', createLimiter('write'), validate({ body: updateAnswerSchema }), answersController.editAnswer);
router.delete('/answers/:answerId', createLimiter('write'), answersController.deleteAnswer);

// ── Endorsement (lecturer only) ──
router.patch('/answers/:answerId/endorse', createLimiter('write'), requireRole('lecturer', 'admin'), answersController.endorseAnswer);

// ── Upvote / Lock (lecturer only) ──
router.patch('/answers/:answerId/upvote', createLimiter('write'), requireRole('lecturer', 'admin'), answersController.upvoteAnswer);

// ── Wiki revision history ──
router.get('/answers/:answerId/revisions', createLimiter('read'), answersController.getRevisions);

module.exports = router;
