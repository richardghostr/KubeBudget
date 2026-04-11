const logger = require('../config/logger');

class AppError extends Error {
  constructor(message, statusCode, code) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}

class NotFoundError     extends AppError { constructor(m) { super(m, 404, 'NOT_FOUND'); } }
class ConflictError     extends AppError { constructor(m) { super(m, 409, 'CONFLICT'); } }
class UnauthorizedError extends AppError { constructor(m) { super(m || 'Unauthorized', 401, 'UNAUTHORIZED'); } }

const errorHandler = (err, req, res, _next) => {
  if (err.isOperational) {
    return res.status(err.statusCode).json({ error: err.message, code: err.code });
  }
  logger.error({ message: err.message, stack: err.stack, path: req.path });
  res.status(500).json({ error: 'Internal server error', code: 'INTERNAL' });
};

module.exports = { AppError, NotFoundError, ConflictError, UnauthorizedError, errorHandler };