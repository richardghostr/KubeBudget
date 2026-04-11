const winston = require('winston');

const isDev = process.env.NODE_ENV !== 'production';

// ─── Formats ──────────────────────────────────────────────────────────────────

// Production: compact JSON — one line per log, parseable by ELK / Loki
const jsonFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Development: human-readable colorized output
const prettyFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ timestamp, level, message, service, requestId, ...rest }) => {
    const ctx = requestId ? ` [${requestId}]` : '';
    const extra = Object.keys(rest).length ? ' ' + JSON.stringify(rest) : '';
    return `${timestamp} ${level}${ctx} [${service}] ${message}${extra}`;
  })
);

// ─── Logger instance ──────────────────────────────────────────────────────────
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: isDev ? prettyFormat : jsonFormat,
  defaultMeta: {
    service: 'transaction-service',
    env: process.env.NODE_ENV || 'development',
  },
  transports: [new winston.transports.Console()],
  // Do not crash process on unhandled log errors
  exitOnError: false,
});

// ─── Request-scoped child logger ──────────────────────────────────────────────
// Usage: const reqLogger = logger.child({ requestId: req.id, userId: req.user?.sub });
logger.child = (meta) => logger.child(meta);

// ─── Express middleware: attach logger + requestId to req ────────────────────
logger.requestMiddleware = (req, _res, next) => {
  req.requestId = req.headers['x-request-id'] || require('crypto').randomUUID();
  req.log = logger.child({ requestId: req.requestId, userId: req.user?.sub });
  next();
};

module.exports = logger;