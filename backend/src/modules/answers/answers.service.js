/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Answers Service (Business Logic)
 * ═══════════════════════════════════════════════════════════════
 * 
 * Handles answer CRUD, wiki-style editing, endorsement, and upvoting.
 * 
 * Key business rules:
 *   1. MAX 3 ANSWERS per question — enforced here
 *   2. WIKI EDITING: Any enrolled student can edit any answer
 *      (unless the answer is locked via upvote)
 *   3. ENDORSEMENT: Only the assigned lecturer can endorse
 *   4. UPVOTE: Only lecturers can upvote — upvoting LOCKS the answer
 *      from further editing, preserving lecturer-validated content
 *   5. EDIT HISTORY: Every edit creates an append-only revision
 *      with the previous body snapshot
 * ═══════════════════════════════════════════════════════════════
 */

const Answer = require('./answers.model');
const Question = require('../questions/questions.model');
const User = require('../auth/auth.model');
const { isUserEnrolled, isAssignedLecturer } = require('../units/units.service');
const { createNotification } = require('../notifications/notifications.service');
const AppError = require('../../shared/AppError');
const { ANSWER_LIMITS, NOTIFICATION_TYPES } = require('../../shared/constants');
const logger = require('../../shared/logger');

const log = logger.child({ module: 'answers-service' });

/**
 * Post an answer to a question.
 * Enforces max 3 answers per question.
 * User must be enrolled in the question's unit.
 */
const createAnswer = async (questionId, data, userId) => {
  // 1. Find the question
  const question = await Question.findById(questionId);
  if (!question) {
    throw new AppError(404, 'Question not found.');
  }

  // 2. Check enrollment
  const enrolled = await isUserEnrolled(userId, question.unitId);
  if (!enrolled) {
    throw new AppError(403, 'You must be enrolled in this unit to answer questions.');
  }

  // 3. Check max answers limit
  if (question.answerCount >= ANSWER_LIMITS.MAX_PER_QUESTION) {
    throw new AppError(400, `This question has reached the maximum of ${ANSWER_LIMITS.MAX_PER_QUESTION} answers.`);
  }

  // 4. Check if user already answered this question
  const existingAnswer = await Answer.findOne({ questionId, authorId: userId });
  if (existingAnswer) {
    throw new AppError(409, 'You have already answered this question. Edit your existing answer instead.');
  }

  // 5. Create the answer with initial edit history entry
  const answer = await Answer.create({
    body: data.body,
    authorId: userId,
    questionId,
    currentVersion: 1,
    editHistory: [
      {
        body: data.body,
        editorId: userId,
        version: 1,
        editSummary: 'Initial answer',
      },
    ],
  });

  // 6. Increment question's answer count
  await Question.findByIdAndUpdate(questionId, { $inc: { answerCount: 1 } });

  log.info('Answer created', { answerId: answer._id, questionId, userId });

  return answer;
};

/**
 * List answers for a question.
 * Endorsed answers appear first, then upvoted, then by recency.
 */
const listAnswers = async (questionId, userId) => {
  const question = await Question.findById(questionId);
  if (!question) {
    throw new AppError(404, 'Question not found.');
  }

  // Verify enrollment
  const enrolled = await isUserEnrolled(userId, question.unitId);
  if (!enrolled) {
    throw new AppError(403, 'You must be enrolled in this unit to view answers.');
  }

  const answers = await Answer.find({ questionId })
    .populate('authorId', 'pseudonym role reputationScore')
    .populate('endorsedBy', 'pseudonym name')
    .populate('upvotedBy', 'pseudonym name')
    .populate('lastEditedBy', 'pseudonym')
    .sort({ endorsed: -1, upvoted: -1, createdAt: 1 }) // Endorsed first
    .lean();

  return answers;
};

/**
 * Wiki-style edit of an answer.
 * 
 * Rules:
 *   - Any enrolled user can edit (wiki-style)
 *   - BLOCKED if answer is locked (upvoted by lecturer)
 *   - Previous body saved to editHistory before overwriting
 *   - Version number incremented
 */
const editAnswer = async (answerId, data, userId) => {
  const answer = await Answer.findById(answerId);
  if (!answer) {
    throw new AppError(404, 'Answer not found.');
  }

  // Check if locked (upvoted answers cannot be edited)
  if (answer.isLocked) {
    throw new AppError(423, 'This answer has been upvoted by a lecturer and is locked from editing.');
  }

  // Verify enrollment in the question's unit
  const question = await Question.findById(answer.questionId);
  if (!question) {
    throw new AppError(404, 'Parent question not found.');
  }
  const enrolled = await isUserEnrolled(userId, question.unitId);
  if (!enrolled) {
    throw new AppError(403, 'You must be enrolled in this unit to edit answers.');
  }

  // Save current version to edit history (append-only)
  const newVersion = answer.currentVersion + 1;
  answer.editHistory.push({
    body: data.body,
    editorId: userId,
    version: newVersion,
    editSummary: data.editSummary || '',
  });

  // Update current content
  answer.body = data.body;
  answer.lastEditedBy = userId;
  answer.currentVersion = newVersion;

  await answer.save();

  log.info('Answer edited (wiki)', {
    answerId,
    userId,
    version: newVersion,
  });

  // ── Notify the original answer author (if editor is someone else) ──
  if (answer.authorId.toString() !== userId) {
    const editor = await User.findById(userId).select('pseudonym').lean();
    const editorName = editor?.pseudonym || 'Someone';

    createNotification(
      answer.authorId,
      NOTIFICATION_TYPES.ANSWER_EDITED,
      'Your answer was edited',
      `${editorName} made a wiki edit to your answer (v${newVersion}).`,
      { answerId, questionId: answer.questionId, editorId: userId }
    ).catch((err) => log.error('Failed to send answer-edited notification', { err }));
  }

  return answer;
};

/**
 * Endorse an answer (lecturer only, must be assigned to unit).
 * Endorsed answers get pinned to the top and visually distinguished.
 */
const endorseAnswer = async (answerId, lecturerId) => {
  const answer = await Answer.findById(answerId);
  if (!answer) {
    throw new AppError(404, 'Answer not found.');
  }

  const question = await Question.findById(answer.questionId);
  if (!question) {
    throw new AppError(404, 'Parent question not found.');
  }

  // Verify: lecturer must be assigned to the unit
  const isAssigned = await isAssignedLecturer(lecturerId, question.unitId);
  if (!isAssigned) {
    throw new AppError(403, 'You can only endorse answers in units you are assigned to.');
  }

  // Toggle endorsement
  if (answer.endorsed) {
    // Un-endorse
    answer.endorsed = false;
    answer.endorsedBy = null;
    answer.endorsedAt = null;
    await Question.findByIdAndUpdate(answer.questionId, { hasEndorsedAnswer: false });
  } else {
    // Endorse
    answer.endorsed = true;
    answer.endorsedBy = lecturerId;
    answer.endorsedAt = new Date();
    await Question.findByIdAndUpdate(answer.questionId, { hasEndorsedAnswer: true });
  }

  await answer.save();

  log.info(`Answer ${answer.endorsed ? 'endorsed' : 'un-endorsed'}`, {
    answerId,
    lecturerId,
  });

  // ── Notify on endorsement (not un-endorsement) ──
  if (answer.endorsed) {
    const lecturer = await User.findById(lecturerId).select('pseudonym').lean();
    const lecturerName = lecturer?.pseudonym || 'A lecturer';

    // Notify the answer author
    if (answer.authorId.toString() !== lecturerId) {
      createNotification(
        answer.authorId,
        NOTIFICATION_TYPES.ANSWER_ENDORSED,
        'Your answer was endorsed!',
        `${lecturerName} endorsed your answer as a verified response.`,
        { answerId, questionId: answer.questionId, lecturerId }
      ).catch((err) => log.error('Failed to send endorsement notification to answer author', { err }));
    }

    // Notify the question author
    if (question.authorId.toString() !== lecturerId) {
      createNotification(
        question.authorId,
        NOTIFICATION_TYPES.ANSWER_ENDORSED,
        'An answer to your question was endorsed!',
        `${lecturerName} endorsed an answer on your question.`,
        { answerId, questionId: question._id, lecturerId }
      ).catch((err) => log.error('Failed to send endorsement notification to question author', { err }));
    }
  }

  return answer;
};

/**
 * Upvote an answer (lecturer only).
 * LOCKS the answer from further editing.
 */
const upvoteAnswer = async (answerId, lecturerId) => {
  const answer = await Answer.findById(answerId);
  if (!answer) {
    throw new AppError(404, 'Answer not found.');
  }

  const question = await Question.findById(answer.questionId);
  if (!question) {
    throw new AppError(404, 'Parent question not found.');
  }

  // Verify: lecturer must be assigned to the unit
  const isAssigned = await isAssignedLecturer(lecturerId, question.unitId);
  if (!isAssigned) {
    throw new AppError(403, 'You can only upvote answers in units you are assigned to.');
  }

  // Toggle upvote
  if (answer.upvoted) {
    // Remove upvote — unlock
    answer.upvoted = false;
    answer.upvotedBy = null;
    answer.upvotedAt = null;
    answer.isLocked = false;
  } else {
    // Upvote — lock
    answer.upvoted = true;
    answer.upvotedBy = lecturerId;
    answer.upvotedAt = new Date();
    answer.isLocked = true;
  }

  await answer.save();

  log.info(`Answer ${answer.upvoted ? 'upvoted (locked)' : 'un-upvoted (unlocked)'}`, {
    answerId,
    lecturerId,
  });

  // ── Notify the answer author on upvote (not un-upvote) ──
  if (answer.upvoted && answer.authorId.toString() !== lecturerId) {
    const lecturer = await User.findById(lecturerId).select('pseudonym').lean();
    const lecturerName = lecturer?.pseudonym || 'A lecturer';

    createNotification(
      answer.authorId,
      NOTIFICATION_TYPES.ANSWER_UPVOTED,
      'Your answer was upvoted!',
      `${lecturerName} upvoted your answer. It is now locked as a verified response.`,
      { answerId, questionId: answer.questionId, lecturerId }
    ).catch((err) => log.error('Failed to send upvote notification', { err }));
  }

  return answer;
};

/**
 * Delete an answer (author or admin only).
 */
const deleteAnswer = async (answerId, userId, userRole) => {
  const answer = await Answer.findById(answerId);
  if (!answer) {
    throw new AppError(404, 'Answer not found.');
  }

  if (answer.authorId.toString() !== userId && userRole !== 'admin' && userRole !== 'lecturer') {
    throw new AppError(403, 'You can only delete your own answers.');
  }

  // Decrement question's answer count
  await Question.findByIdAndUpdate(answer.questionId, { $inc: { answerCount: -1 } });

  await Answer.findByIdAndDelete(answerId);
  log.info('Answer deleted', { answerId, userId });
};

/**
 * Get revision history for an answer.
 */
const getRevisionHistory = async (answerId, userId) => {
  const answer = await Answer.findById(answerId)
    .populate('editHistory.editorId', 'pseudonym')
    .lean();

  if (!answer) {
    throw new AppError(404, 'Answer not found.');
  }

  // Verify enrollment
  const question = await Question.findById(answer.questionId);
  const enrolled = await isUserEnrolled(userId, question.unitId);
  if (!enrolled) {
    throw new AppError(403, 'You must be enrolled to view revision history.');
  }

  return answer.editHistory.sort((a, b) => b.version - a.version);
};

module.exports = {
  createAnswer,
  listAnswers,
  editAnswer,
  endorseAnswer,
  upvoteAnswer,
  deleteAnswer,
  getRevisionHistory,
};
