const amqp = require('amqplib');
const logger = require('./logger');

let channel = null;

async function connect() {
  const conn = await amqp.connect(process.env.RABBITMQ_URL);
  channel = await conn.createChannel();

  conn.on('error', (err) => logger.error({ message: 'RabbitMQ connection error', error: err.message }));
  conn.on('close', () => {
    logger.warn('RabbitMQ connection closed — retrying in 5s');
    setTimeout(connect, 5000);
  });

  logger.info('RabbitMQ connected');
}

async function publish(routingKey, payload) {
  if (!channel) throw new Error('RabbitMQ channel not ready');
  const exchange = 'kubebudget';
  await channel.assertExchange(exchange, 'topic', { durable: true });
  channel.publish(exchange, routingKey, Buffer.from(JSON.stringify(payload)), { persistent: true });
  logger.info({ message: 'Event published', routingKey, payload });
}

function getChannel() { return channel; }

module.exports = { connect, publish, getChannel };