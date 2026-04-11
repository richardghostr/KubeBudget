const express = require('express');
const { metricsMiddleware, register } = require('./config/metrics');
const { connect } = require('./config/rabbitmq');
const healthRouter = require('../../shared/health');
const txRoutes = require('./routes/transaction.routes');
const db = require('./config/db');
const logger = require('./config/logger');

const app = express();
app.use(express.json());
app.use(metricsMiddleware);

app.use('/api/v1/transactions', txRoutes);

app.use(healthRouter(async () => {
  await db.query('SELECT 1');
}));

app.get('/metrics', async (_req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.use((err, _req, res, _next) => {
  if (err.isOperational) return res.status(err.statusCode).json({ error: err.message, code: err.code });
  logger.error({ message: err.message, stack: err.stack });
  res.status(500).json({ error: 'Internal server error', code: 'INTERNAL' });
});

const PORT = process.env.PORT || 3003;

(async () => {
  await connect(); // RabbitMQ before accepting traffic
  app.listen(PORT, () => logger.info(`transaction-service listening on port ${PORT}`));
})();

module.exports = app;