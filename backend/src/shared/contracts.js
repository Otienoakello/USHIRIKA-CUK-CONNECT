/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Shared Contracts (Frontend ↔ Backend Bridge)
 * ═══════════════════════════════════════════════════════════════
 * 
 * THIS FILE IS THE SINGLE SOURCE OF TRUTH for all data shapes,
 * API endpoint paths, roles, and validation rules that must be
 * consistent between the backend and the frontend.
 * 
 * ┌─────────────────────────────────────────────────────────┐
 * │ FRONTEND AGENT: Import or mirror these values exactly.  │
 * │ Any mismatch here causes integration bugs.              │
 * └─────────────────────────────────────────────────────────┘
 * 
 * Sections:
 *   1. API_ENDPOINTS — route paths used for axios + express
 *   2. ROLES — user role enum (gates UI + middleware)
 *   3. RESPONSE_SHAPE — expected API response format
 *   4. VALIDATION_RULES — shared form/schema rules
 *   5. ERROR_CODES — standardized error identifiers
 *   6. NOTIFICATION_TYPES — used by frontend + backend
 *   7. JWT_PAYLOAD_SHAPE — what's inside the access token
 * ═══════════════════════════════════════════════════════════════
 */

// ── 1. API Endpoint Paths ──
const API_ENDPOINTS = Object.freeze({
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
const ROLES = Object.freeze({
  STUDENT: 'student',
  LECTURER: 'lecturer',
  ADMIN: 'admin',
});

// ── 3. Expected API Response Shape ──
// Every response from the backend follows this format.
// Frontend Axios interceptor should parse this.
const RESPONSE_SHAPE = {
  success: {
    status: 'success',         // always "success"
    message: 'string',         // human-readable message
    data: 'object|array|null', // the payload
    meta: {
      requestId: 'string',    // UUID for log correlation
      timestamp: 'string',    // ISO 8601
    },
  },
  error: {
    status: 'fail|error',      // "fail" for 4xx, "error" for 5xx
    message: 'string',
    errors: '[{field, message}] | null', // validation errors
    meta: {
      requestId: 'string',
      timestamp: 'string',
    },
  },
};

// ── 4. Validation Rules (shared between frontend forms + backend Zod schemas) ──
const VALIDATION_RULES = Object.freeze({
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
    maxLength: 300,
    message: 'Question title must be between 10 and 300 characters.',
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

// ── 5. Standard Error Codes ──
const ERROR_CODES = Object.freeze({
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

// ── 6. Notification Types ──
const NOTIFICATION_TYPES = Object.freeze({
  NEW_QUESTION: 'NEW_QUESTION',
  NEW_ANSWER: 'NEW_ANSWER',
  ANSWER_ENDORSED: 'ANSWER_ENDORSED',
  ANSWER_UPVOTED: 'ANSWER_UPVOTED',
  ANSWER_EDITED: 'ANSWER_EDITED',
  MENTION: 'MENTION',
  SYSTEM: 'SYSTEM',
});

// ── 7. JWT Payload Shape ──
// What's inside the decoded access token. Frontend's AuthContext
// should store this after decoding.
const JWT_PAYLOAD_SHAPE = {
  sub: 'string (user ID)',
  role: 'student | lecturer | admin',
  pseudonym: 'string (e.g., Curious_Falcon_42)',
  idVerified: 'boolean',
  iat: 'number (issued at)',
  exp: 'number (expiry)',
};

module.exports = {
  API_ENDPOINTS,
  ROLES,
  RESPONSE_SHAPE,
  VALIDATION_RULES,
  ERROR_CODES,
  NOTIFICATION_TYPES,
  JWT_PAYLOAD_SHAPE,
};
