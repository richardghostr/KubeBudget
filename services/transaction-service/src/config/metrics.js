const client = require('prom-client');

const register = new client.Registry();

// ─── Default Node.js metrics (CPU, memory, event loop, GC…) ─────────────────
client.collectDefaultMetrics({
  register,
  labels: { service: 'transaction-service' },
  gcDurationBuckets: [0.001, 0.01, 0.1, 1, 2, 5],
});

// ─── HTTP metrics ─────────────────────────────────────────────────────────────

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request latency in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2],
  registers: [register],
});

const httpRequestTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

const httpRequestsInFlight = new client.Gauge({
  name: 'http_requests_in_flight',
  help: 'Number of HTTP requests currently being processed',
  labelNames: ['method'],
  registers: [register],
});

// ─── Business metrics ─────────────────────────────────────────────────────────

const transactionsCreated = new client.Counter({
  name: 'transactions_created_total',
  help: 'Total number of transactions created',
  labelNames: ['type'],          // income | expense
  registers: [register],
});

const transactionAmount = new client.Histogram({
  name: 'transaction_amount',
  help: 'Distribution of transaction amounts',
  labelNames: ['type'],
  buckets: [1, 5, 10, 50, 100, 250, 500, 1000, 5000],
  registers: [register],
});

const transactionErrors = new client.Counter({
  name: 'transaction_errors_total',
  help: 'Total number of transaction operation errors',
  labelNames: ['operation', 'reason'], // operation: create|delete, reason: not_found|forbidden|internal
  registers: [register],
});

// ─── Database pool metrics ────────────────────────────────────────────────────

const dbPoolTotal = new client.Gauge({
  name: 'db_pool_total_connections',
  help: 'Total DB pool connections (idle + active)',
  registers: [register],
});

const dbPoolIdle = new client.Gauge({
  name: 'db_pool_idle_connections',
  help: 'Idle DB pool connections',
  registers: [register],
});

const dbPoolWaiting = new client.Gauge({
  name: 'db_pool_waiting_requests',
  help: 'Requests waiting for a DB connection',
  registers: [register],
});

// ─── Pool observer: call with pg.Pool instance after connection ───────────────
function observeDbPool(pool) {
  setInterval(() => {
    dbPoolTotal.set(pool.totalCount);
    dbPoolIdle.set(pool.idleCount);
    dbPoolWaiting.set(pool.waitingCount);
  }, 5_000);
}

// ─── RabbitMQ publish metrics ─────────────────────────────────────────────────

const eventsPublished = new client.Counter({
  name: 'events_published_total',
  help: 'Total events published to RabbitMQ',
  labelNames: ['routing_key', 'status'], // status: success | failure
  registers: [register],
});

// ─── HTTP middleware ──────────────────────────────────────────────────────────

const metricsMiddleware = (req, res, next) => {
  const end = httpRequestDuration.startTimer();
  httpRequestsInFlight.inc({ method: req.method });

  res.on('finish', () => {
    const labels = {
      method: req.method,
      route: req.route?.path ?? req.path,
      status_code: res.statusCode,
    };
    end(labels);
    httpRequestTotal.inc(labels);
    httpRequestsInFlight.dec({ method: req.method });
  });

  next();
};

module.exports = {
  register,
  metricsMiddleware,
  // business
  transactionsCreated,
  transactionAmount,
  transactionErrors,
  eventsPublished,
  // infra
  observeDbPool,
};