const express = require('express');
const { connect, consume } = require('./config/rabbitmq');
const { onBudgetExceeded } = require('./consumers/budget.consumer');
const { register } = require('./config/metrics');
const healthRouter = require('../../../shared/health');
const logger = require('./config/logger');

const app = express();

// Notification service exposes only infra endpoints (no business HTTP routes)
app.use(healthRouter(async () => {
  // If RabbitMQ channel died, readiness fails and K8s removes from LB
  const { getChannel } = require('./config/rabbitmq');
  if (!getChannel()) throw new Error('RabbitMQ channel not available');
}));

app.get('/metrics', async (_req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

const PORT = process.env.PORT || 3005;

(async () => {
  await connect();
  await consume('budget.exceeded', onBudgetExceeded);
  app.listen(PORT, () => logger.info(`notification-service listening on port ${PORT}`));
})();

module.exports = app;