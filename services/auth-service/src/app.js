const express = require('express');
const { metricsMiddleware, register } = require('./config/metrics');
const { errorHandler } = require('./middleware/error');
const healthRouter = require('../../../shared/health');
const authRoutes = require('./routes/auth.routes');
const db = require('./config/db');

const app = express();

app.use(express.json());
app.use(metricsMiddleware);

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/v1/auth', authRoutes);

// ─── Infra endpoints ─────────────────────────────────────────────────────────
app.use(healthRouter(async () => {
  await db.query('SELECT 1');
}));

app.get('/metrics', async (_req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// ─── Error handler (must be last) ────────────────────────────────────────────
app.use(errorHandler);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  require('./config/logger').info(`auth-service listening on port ${PORT}`);
});

module.exports = app;