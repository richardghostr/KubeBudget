const jwt = require('jsonwebtoken');
const { ZodError } = require('zod');
const logger = require('./logger');

// ─── Custom error classes ────────────────────────────────────────────────────

class AppError extends Error {
  constructor(message, statusCode, code) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}

class NotFoundError   extends AppError { constructor(m) { super(m, 404, 'NOT_FOUND'); } }
class ConflictError   extends AppError { constructor(m) { super(m, 409, 'CONFLICT'); } }
class ForbiddenError  extends AppError { constructor(m) { super(m, 403, 'FORBIDDEN'); } }
class UnauthorizedError extends AppError { constructor(m) { super(m || 'Unauthorized', 401, 'UNAUTHORIZED'); } }
class ValidationError extends AppError { constructor(m) { super(m, 422, 'VALIDATION_ERROR'); } }

// ─── JWT middleware ──────────────────────────────────────────────────────────

const requireAuth = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Missing token'));
  }
  try {
    req.user = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired token'));
  }
};

// ─── Zod validation middleware factory ──────────────────────────────────────

const validate = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (err) {
    if (err instanceof ZodError) {
      return res.status(422).json({
        error: 'Validation failed',
        code: 'VALIDATION_ERROR',
        fields: err.errors.map((e) => ({
          path: e.path.join('.'),
          message: e.message,
        })),
      });
    }
    next(err);
  }
};

// ─── Global error handler (mount last in app.js) ────────────────────────────

const errorHandler = (err, req, res, _next) => {
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
  }

  logger.error({
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  res.status(500).json({ error: 'Internal server error', code: 'INTERNAL' });
};

module.exports = {
  requireAuth,
  validate,
  errorHandler,
  AppError,
  NotFoundError,
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
  ValidationError,
};