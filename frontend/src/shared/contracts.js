/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Frontend Contracts 
 *
 * Synced with: backend/src/shared/contracts.js
 */

// ── 1. API Endpoint Paths ──
export const API_ENDPOINTS = Object.freeze({
  // Auth
  REGISTER: '/api/auth/register',
  LOGIN: '/api/auth/login',
  LOGOUT: '/api/auth/logout',
  REFRESH_TOKEN: '/api/auth/refresh',
  GET_ME: '/api/auth/me',
  VERIFY_OTP: '/api/auth/verify-otp',
  RESEND_OTP: '/api/auth/resend-otp',
  VERIFY_LOGIN_OTP: '/api/auth/verify-login-otp',
  RESET_PASSWORD: '/api/auth/reset-password',

  // Admin
  CREATE_LECTURER: '/api/auth/create-lecturer',
  LIST_USERS: '/api/auth/users',
  ADMIN_STATS: '/api/auth/stats',

  // Units
  LIST_UNITS: '/api/units',
  CREATE_UNIT: '/api/units',
  GET_UNIT: '/api/units/:unitId',
  ENROLL_UNIT: '/api/units/:unitId/enroll',
  UNIT_MEMBERS: '/api/units/:unitId/members',

  // Questions
  LIST_QUESTIONS: '/api/units/:unitId/questions',
  CREATE_QUESTION: '/api/units/:unitId/questions',
  GET_QUESTION: '/api/questions/:questionId',
  UPDATE_QUESTION: '/api/questions/:questionId',
  DELETE_QUESTION: '/api/questions/:questionId',

  // Answers
  LIST_ANSWERS: '/api/questions/:questionId/answers',
  CREATE_ANSWER: '/api/questions/:questionId/answers',
  UPDATE_ANSWER: '/api/answers/:answerId',
  DELETE_ANSWER: '/api/answers/:answerId',
  ENDORSE_ANSWER: '/api/answers/:answerId/endorse',
  UPVOTE_ANSWER: '/api/answers/:answerId/upvote',

  // Wiki Revisions
  LIST_REVISIONS: '/api/answers/:answerId/revisions',

  // Notifications
  LIST_NOTIFICATIONS: '/api/notifications',
  MARK_READ: '/api/notifications/:notificationId/read',
  MARK_ALL_READ: '/api/notifications/read-all',
});

// ── 2. User Roles ──
export const ROLES = Object.freeze({
  STUDENT: 'student',
  LECTURER: 'lecturer',
  ADMIN: 'admin',
});

// ── 3. Validation Rules (mirrored from backend Zod schemas) ──
export const VALIDATION_RULES = Object.freeze({
  password: {
    minLength: 8,
    maxLength: 128,
    requireUppercase: true,
    requireLowercase: true,
    requireDigit: true,
    message: 'Password must be at least 8 characters with uppercase, lowercase, and a digit.',
  },
  email: {
    pattern: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
    message: 'Must be a valid email address.',
  },
  name: {
    minLength: 2,
    maxLength: 100,
    message: 'Name must be between 2 and 100 characters.',
  },
  registrationNumber: {
    pattern: /^[A-Z]{2,5}\d{2}\/\d{3,5}\/\d{4}$/,
    message: 'Registration number format: e.g., BCSC01/0049/2021',
  },
  questionTitle: {
    minLength: 10,
    maxLength: 3000,
    message: 'Question title must be between 10 and 3000 characters.',
  },
  questionBody: {
    minLength: 20,
    maxLength: 10000,
    message: 'Question body must be between 20 and 10,000 characters.',
  },
  answerBody: {
    minLength: 10,
    maxLength: 10000,
    message: 'Answer must be between 10 and 10,000 characters.',
  },
  unitCode: {
    pattern: /^[A-Z]{2,5}\s?\d{3,4}$/,
    message: 'Unit code format: e.g., COMP401 or ICS 2201',
  },
});

// ── 4. Standard Error Codes ──
export const ERROR_CODES = Object.freeze({
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  ACCOUNT_SUSPENDED: 'ACCOUNT_SUSPENDED',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TOKEN_INVALID: 'TOKEN_INVALID',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  DUPLICATE_EMAIL: 'DUPLICATE_EMAIL',
  NOT_FOUND: 'NOT_FOUND',
  FORBIDDEN: 'FORBIDDEN',
  NOT_ENROLLED: 'NOT_ENROLLED',
  MAX_ANSWERS_REACHED: 'MAX_ANSWERS_REACHED',
  ANSWER_LOCKED: 'ANSWER_LOCKED',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  SERVER_ERROR: 'SERVER_ERROR',
});

// ── 5. Notification Types ──
export const NOTIFICATION_TYPES = Object.freeze({
  NEW_QUESTION: 'NEW_QUESTION',
  NEW_ANSWER: 'NEW_ANSWER',
  ANSWER_ENDORSED: 'ANSWER_ENDORSED',
  ANSWER_UPVOTED: 'ANSWER_UPVOTED',
  ANSWER_EDITED: 'ANSWER_EDITED',
  MENTION: 'MENTION',
  SYSTEM: 'SYSTEM',
});

// ── Helper: replace route params ──
export const buildUrl = (template, params = {}) => {
  let url = template;
  Object.entries(params).forEach(([key, value]) => {
    url = url.replace(`:${key}`, value);
  });
  return url;
};
