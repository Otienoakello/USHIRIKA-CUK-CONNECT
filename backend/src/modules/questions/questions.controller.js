/**
 * CUK CONNECT — Questions Controller
 */
const questionsService = require('./questions.service');
const catchAsync = require('../../shared/catchAsync');
const { success } = require('../../shared/response');

const createQuestion = catchAsync(async (req, res) => {
  const question = await questionsService.createQuestion(
    req.params.unitId,
    req.body,
    req.user.id,
    req.files || []
  );
  success(res, 201, 'Question posted successfully.', { question });
});

const listQuestions = catchAsync(async (req, res) => {
  const result = await questionsService.listQuestions(req.params.unitId, req.query, req.user.id);
  success(res, 200, 'Questions retrieved.', result);
});

const getQuestion = catchAsync(async (req, res) => {
  const question = await questionsService.getQuestionById(req.params.questionId, req.user.id);
  success(res, 200, 'Question retrieved.', { question });
});

const updateQuestion = catchAsync(async (req, res) => {
  const question = await questionsService.updateQuestion(req.params.questionId, req.body, req.user.id);
  success(res, 200, 'Question updated.', { question });
});

const deleteQuestion = catchAsync(async (req, res) => {
  await questionsService.deleteQuestion(req.params.questionId, req.user.id, req.user.role);
  success(res, 200, 'Question deleted.');
});

module.exports = { createQuestion, listQuestions, getQuestion, updateQuestion, deleteQuestion };
