const amqp = require('amqplib');
const logger = require('./logger');

let channel = null;
const EXCHANGE = 'kubebudget';

async function connect() {
  const conn = await amqp.connect(process.env.RABBITMQ_URL);
  channel = await conn.createChannel();

  conn.on('error', (err) => logger.error({ message: 'RabbitMQ error', error: err.message }));
  conn.on('close', () => {
    logger.warn('RabbitMQ closed — reconnecting in 5s');
    setTimeout(connect, 5000);
  });

  await channel.assertExchange(EXCHANGE, 'topic', { durable: true });
  logger.info('RabbitMQ connected (budget-service)');
}

async function consume(routingKey, handler) {
  const q = await channel.assertQueue('', { exclusive: true });
  await channel.bindQueue(q.queue, EXCHANGE, routingKey);
  channel.consume(q.queue, async (msg) => {
    if (!msg) return;
    try {
      const payload = JSON.parse(msg.content.toString());
      await handler(payload);
      channel.ack(msg);
    } catch (err) {
      logger.error({ message: 'Consumer error', error: err.message, routingKey });
      channel.nack(msg, false, false); // dead-letter, no requeue
    }
  });
  logger.info({ message: 'Consumer registered', routingKey });
}

async function publish(routingKey, payload) {
  if (!channel) throw new Error('Channel not ready');
  channel.publish(EXCHANGE, routingKey, Buffer.from(JSON.stringify(payload)), { persistent: true });
}

module.exports = { connect, consume, publish };