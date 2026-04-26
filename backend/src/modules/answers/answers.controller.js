/**
 * CUK CONNECT — Answers Controller
 */
const answersService = require('./answers.service');
const catchAsync = require('../../shared/catchAsync');
const { success } = require('../../shared/response');

const createAnswer = catchAsync(async (req, res) => {
  const answer = await answersService.createAnswer(req.params.questionId, req.body, req.user.id);
  success(res, 201, 'Answer posted successfully.', { answer });
});

const listAnswers = catchAsync(async (req, res) => {
  const answers = await answersService.listAnswers(req.params.questionId, req.user.id);
  success(res, 200, 'Answers retrieved.', { answers });
});

const editAnswer = catchAsync(async (req, res) => {
  const answer = await answersService.editAnswer(req.params.answerId, req.body, req.user.id);
  success(res, 200, 'Answer updated (new revision created).', { answer });
});

const endorseAnswer = catchAsync(async (req, res) => {
  const answer = await answersService.endorseAnswer(req.params.answerId, req.user.id);
  success(res, 200, `Answer ${answer.endorsed ? 'endorsed' : 'un-endorsed'}.`, { answer });
});

const upvoteAnswer = catchAsync(async (req, res) => {
  const answer = await answersService.upvoteAnswer(req.params.answerId, req.user.id);
  success(res, 200, `Answer ${answer.upvoted ? 'upvoted and locked' : 'un-upvoted and unlocked'}.`, { answer });
});

const deleteAnswer = catchAsync(async (req, res) => {
  await answersService.deleteAnswer(req.params.answerId, req.user.id, req.user.role);
  success(res, 200, 'Answer deleted.');
});

const getRevisions = catchAsync(async (req, res) => {
  const revisions = await answersService.getRevisionHistory(req.params.answerId, req.user.id);
  success(res, 200, 'Revision history retrieved.', { revisions });
});

module.exports = { createAnswer, listAnswers, editAnswer, endorseAnswer, upvoteAnswer, deleteAnswer, getRevisions };
