const express = require('express');
const { metricsMiddleware, register } = require('./config/metrics');
const healthRouter = require('../../shared/health');
const userRoutes = require('./routes/transaction.routes');
const db = require('./config/db');
const logger = require('./config/logger');

const app = express();
app.use(express.json());
app.use(metricsMiddleware);

app.use('/api/v1/users', userRoutes);

app.use(healthRouter(async () => { await db.query('SELECT 1'); }));
app.get('/metrics', async (_req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.use((err, _req, res, _next) => {
  if (err.isOperational) return res.status(err.statusCode).json({ error: err.message, code: err.code });
  logger.error({ message: err.message, stack: err.stack });
  res.status(500).json({ error: 'Internal server error', code: 'INTERNAL' });
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => logger.info(`user-service listening on port ${PORT}`));

module.exports = app;