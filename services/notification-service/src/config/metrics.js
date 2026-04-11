const client = require('prom-client');
const register = new client.Registry();
client.collectDefaultMetrics({ register, labels: { service: 'notification-service' } });

const notificationsSent = new client.Counter({
  name: 'notifications_sent_total',
  help: 'Total notifications sent',
  labelNames: ['channel', 'status'], // channel: email|push, status: success|failure
  registers: [register],
});

module.exports = { register, notificationsSent };