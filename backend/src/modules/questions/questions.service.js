/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Questions Service (Business Logic)
 * ═══════════════════════════════════════════════════════════════
 * 
 * CRUD operations for questions within units.
 * 
 * Key rules:
 *   - User must be enrolled in the unit to create/view questions
 *   - Only the author (or admin) can update/delete their question
 *   - Full-text search using MongoDB text index
 *   - Filters: all, unanswered, endorsed, my_questions
 * ═══════════════════════════════════════════════════════════════
 */

const Question = require('./questions.model');
const { isUserEnrolled } = require('../units/units.service');
const AppError = require('../../shared/AppError');
const logger = require('../../shared/logger');
const { escapeRegex } = require('../../utils/sanitize.utils');

const log = logger.child({ module: 'questions-service' });

/**
 * Create a question within a unit.
 * User must be enrolled in the unit.
 * Supports optional file attachments (images, PDFs).
 */
const createQuestion = async (unitId, data, userId, files = []) => {
  // Verify enrollment
  const enrolled = await isUserEnrolled(userId, unitId);
  if (!enrolled) {
    throw new AppError(403, 'You must be enrolled in this unit to post questions.');
  }

  // Map uploaded files to attachment objects
  const attachments = files.map(file => ({
    filename: file.filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    url: `/uploads/${file.filename}`,
  }));

  const question = await Question.create({
    ...data,
    unitId,
    authorId: userId,
    attachments,
  });

  log.info('Question created', {
    questionId: question._id,
    unitId,
    userId,
    attachmentCount: attachments.length,
  });

  return question;
};

/**
 * List questions for a unit with pagination, search, and filters.
 */
const listQuestions = async (unitId, query, userId) => {
  // Verify enrollment
  const enrolled = await isUserEnrolled(userId, unitId);
  if (!enrolled) {
    throw new AppError(403, 'You must be enrolled in this unit to view questions.');
  }

  const { page = 1, limit = 20, search, filter = 'all', sortBy = 'newest' } = query;
  const skip = (page - 1) * limit;

  // Build filter
  const dbFilter = { unitId };

  if (search) {
    const escaped = escapeRegex(search);
    dbFilter.$or = [
      { title: { $regex: escaped, $options: 'i' } },
      { body: { $regex: escaped, $options: 'i' } },
    ];
  }

  switch (filter) {
    case 'unanswered':
      dbFilter.answerCount = 0;
      break;
    case 'endorsed':
      dbFilter.hasEndorsedAnswer = true;
      break;
    case 'my_questions':
      dbFilter.authorId = userId;
      break;
    // 'all' — no additional filter
  }

  // Build sort
  const sortOptions = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    most_answers: { answerCount: -1, createdAt: -1 },
  };
  const sort = sortOptions[sortBy] || sortOptions.newest;

  const [questions, total] = await Promise.all([
    Question.find(dbFilter)
      .populate('authorId', 'pseudonym role reputationScore')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Question.countDocuments(dbFilter),
  ]);

  return {
    questions,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
};

/**
 * Get a single question by ID with its author info.
 */
const getQuestionById = async (questionId, userId) => {
  const question = await Question.findById(questionId)
    .populate('authorId', 'pseudonym role name reputationScore')
    .populate('unitId', 'code name lecturerId')
    .lean();

  if (!question) {
    throw new AppError(404, 'Question not found.');
  }

  // Verify enrollment
  const enrolled = await isUserEnrolled(userId, question.unitId._id || question.unitId);
  if (!enrolled) {
    throw new AppError(403, 'You must be enrolled in this unit to view this question.');
  }

  return question;
};

/**
 * Update a question (author only).
 */
const updateQuestion = async (questionId, data, userId) => {
  const question = await Question.findById(questionId);
  if (!question) {
    throw new AppError(404, 'Question not found.');
  }
  if (question.authorId.toString() !== userId) {
    throw new AppError(403, 'You can only edit your own questions.');
  }

  Object.assign(question, data);
  await question.save();

  log.info('Question updated', { questionId, userId });
  return question;
};

/**
 * Delete a question (author or admin).
 */
const deleteQuestion = async (questionId, userId, userRole) => {
  const question = await Question.findById(questionId);
  if (!question) {
    throw new AppError(404, 'Question not found.');
  }
  if (question.authorId.toString() !== userId && userRole !== 'admin') {
    throw new AppError(403, 'You can only delete your own questions.');
  }

  await Question.findByIdAndDelete(questionId);
  log.info('Question deleted', { questionId, userId });
};

module.exports = {
  createQuestion,
  listQuestions,
  getQuestionById,
  updateQuestion,
  deleteQuestion,
};
