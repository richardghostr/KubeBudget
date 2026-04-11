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
  logger.info('RabbitMQ connected (notification-service)');
}

async function consume(routingKey, handler) {
  const q = await channel.assertQueue(`notification.${routingKey}`, { durable: true });
  await channel.bindQueue(q.queue, EXCHANGE, routingKey);
  channel.consume(q.queue, async (msg) => {
    if (!msg) return;
    try {
      await handler(JSON.parse(msg.content.toString()));
      channel.ack(msg);
    } catch (err) {
      logger.error({ message: 'Notification consumer error', error: err.message, routingKey });
      channel.nack(msg, false, false);
    }
  });
  logger.info({ message: 'Notification consumer ready', routingKey });
}

function getChannel() { return channel; }

module.exports = { connect, consume, getChannel };