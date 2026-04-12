const express = require('express');
const { metricsMiddleware, register, observeDbPool } = require('./config/metrics');
const { connect: connectRabbit } = require('./config/rabbitmq');
const { connect: connectDb, disconnect: disconnectDb, ping, pool } = require('./config/db');
const healthRouter = require('../../../shared/health');
const txRoutes = require('./routes/transaction.routes');
const logger = require('./config/logger');

const app = express();
app.use(express.json());
app.use(metricsMiddleware);

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/v1/transactions', txRoutes);

// ─── Infra endpoints ──────────────────────────────────────────────────────────
app.use(healthRouter(ping));

app.get('/metrics', async (_req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// ─── Global error handler ─────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  if (err.isOperational) return res.status(err.statusCode).json({ error: err.message, code: err.code });
  logger.error({ message: err.message, stack: err.stack, path: req.path });
  res.status(500).json({ error: 'Internal server error', code: 'INTERNAL' });
});

// ─── Startup sequence ─────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3003;

(async () => {
  await connectDb();       // verify DB reachable before opening traffic
  await connectRabbit();   // RabbitMQ for event publishing
  if (typeof observeDbPool === 'function') observeDbPool(pool);

  const server = app.listen(PORT, () =>
    logger.info({ message: 'transaction-service listening', port: PORT })
  );

  const shutdown = async (signal) => {
    logger.info({ message: `${signal} received — shutting down` });
    server.close(async () => { await disconnectDb(); process.exit(0); });
    setTimeout(() => process.exit(1), 10_000);
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));
})();

module.exports = app;