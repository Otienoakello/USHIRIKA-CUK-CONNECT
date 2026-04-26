/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — File Upload Middleware (Multer)
 * ═══════════════════════════════════════════════════════════════
 *
 * Handles multipart/form-data file uploads for questions.
 * Supports images (jpg, png, gif, webp) and documents (pdf).
 *
 * Files are stored in /uploads/ with unique filenames.
 * Max file size: 5MB per file, max 5 files per question.
 * ═══════════════════════════════════════════════════════════════
 */

const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const AppError = require('../shared/AppError');

// Allowed file types
const ALLOWED_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_FILES = 5;

// Storage configuration
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const uploadDir = path.resolve(__dirname, '../../uploads');
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_TYPES[file.mimetype] || path.extname(file.originalname);
    const uniqueName = `${uuidv4()}${ext}`;
    cb(null, uniqueName);
  },
});

// File filter — reject unsupported types
const fileFilter = (_req, file, cb) => {
  if (ALLOWED_TYPES[file.mimetype]) {
    cb(null, true);
  } else {
    cb(
      new AppError(400, `File type "${file.mimetype}" is not allowed. Supported: JPG, PNG, GIF, WebP, PDF.`),
      false
    );
  }
};

// Create multer instance
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES,
  },
});

/**
 * Middleware for question attachments.
 * Accepts up to 5 files under the field name "attachments".
 */
const questionAttachments = upload.array('attachments', MAX_FILES);

/**
 * Wrapper to handle multer errors gracefully.
 */
const handleUpload = (req, res, next) => {
  questionAttachments(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError(400, 'File too large. Maximum size is 5MB per file.'));
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        return next(new AppError(400, `Too many files. Maximum is ${MAX_FILES} files.`));
      }
      return next(new AppError(400, `Upload error: ${err.message}`));
    }
    if (err) {
      return next(err);
    }
    next();
  });
};

module.exports = { handleUpload, ALLOWED_TYPES, MAX_FILE_SIZE, MAX_FILES };
