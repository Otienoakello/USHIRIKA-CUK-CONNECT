/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Application Constants
 * ═══════════════════════════════════════════════════════════════
 */

// ── User Roles ──
const ROLES = Object.freeze({
  STUDENT: 'student',
  LECTURER: 'lecturer',
  ADMIN: 'admin',
});

// ── User Account Statuses ──
const USER_STATUS = Object.freeze({
  PENDING: 'pending',       // Registered but email not verified
  ACTIVE: 'active',         // Email verified, fully active
  SUSPENDED: 'suspended',   // Suspended by admin
});

// ── Notification Types ──
const NOTIFICATION_TYPES = Object.freeze({
  NEW_QUESTION: 'NEW_QUESTION',
  NEW_ANSWER: 'NEW_ANSWER',
  ANSWER_ENDORSED: 'ANSWER_ENDORSED',
  ANSWER_UPVOTED: 'ANSWER_UPVOTED',
  ANSWER_EDITED: 'ANSWER_EDITED',
  MENTION: 'MENTION',
  SYSTEM: 'SYSTEM',
});

// ── Question Filters ──
const QUESTION_FILTERS = Object.freeze({
  ALL: 'all',
  UNANSWERED: 'unanswered',
  ENDORSED: 'endorsed',
  MY_QUESTIONS: 'my_questions',
});

// ── Answer Constraints ──
const ANSWER_LIMITS = Object.freeze({
  MAX_PER_QUESTION: 3,
  MAX_BODY_LENGTH: 10000,
});

// ── Audit Action Types ──
const AUDIT_ACTIONS = Object.freeze({
  USER_REGISTERED: 'USER_REGISTERED',
  USER_LOGIN: 'USER_LOGIN',
  USER_LOGIN_FAILED: 'USER_LOGIN_FAILED',
  USER_LOGOUT: 'USER_LOGOUT',
  EMAIL_VERIFIED: 'EMAIL_VERIFIED',
  QUESTION_CREATED: 'QUESTION_CREATED',
  QUESTION_UPDATED: 'QUESTION_UPDATED',
  QUESTION_DELETED: 'QUESTION_DELETED',
  ANSWER_CREATED: 'ANSWER_CREATED',
  ANSWER_EDITED: 'ANSWER_EDITED',
  ANSWER_ENDORSED: 'ANSWER_ENDORSED',
  ANSWER_UPVOTED: 'ANSWER_UPVOTED',
  UNIT_CREATED: 'UNIT_CREATED',
  USER_ENROLLED: 'USER_ENROLLED',
  LECTURER_CREATED: 'LECTURER_CREATED',
  ACCESS_DENIED: 'ACCESS_DENIED',
});

// ── Pseudonym Word Lists ──
const PSEUDONYM_ADJECTIVES = [
  'Brilliant', 'Curious', 'Eager', 'Focused', 'Inventive',
  'Keen', 'Logical', 'Noble', 'Quick', 'Sharp',
  'Thoughtful', 'Wise', 'Bold', 'Calm', 'Diligent',
  'Swift', 'Bright', 'Clever', 'Daring', 'Gentle',
  'Humble', 'Joyful', 'Lively', 'Merry', 'Nimble',
  'Proud', 'Quiet', 'Rapid', 'Steady', 'Vivid',
];

const PSEUDONYM_NOUNS = [
  'Scholar', 'Falcon', 'Phoenix', 'Eagle', 'Lion',
  'Tiger', 'Panda', 'Hawk', 'Owl', 'Fox',
  'Wolf', 'Bear', 'Dolphin', 'Raven', 'Cobra',
  'Jaguar', 'Lynx', 'Osprey', 'Crane', 'Otter',
  'Badger', 'Heron', 'Swift', 'Ibis', 'Kite',
  'Mamba', 'Rhino', 'Gazelle', 'Cheetah', 'Viper',
];

module.exports = {
  ROLES,
  USER_STATUS,
  NOTIFICATION_TYPES,
  QUESTION_FILTERS,
  ANSWER_LIMITS,
  AUDIT_ACTIONS,
  PSEUDONYM_ADJECTIVES,
  PSEUDONYM_NOUNS,
};
