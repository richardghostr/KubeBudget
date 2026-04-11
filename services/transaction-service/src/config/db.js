const { Pool } = require('pg');
const logger = require('./logger');

// ─── Pool configuration ───────────────────────────────────────────────────────
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: parseInt(process.env.DB_POOL_MAX || '10'),
  min: parseInt(process.env.DB_POOL_MIN || '2'),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 3_000,
  allowExitOnIdle: false,
});

// ─── Pool-level error (client checkt out, idle crash, etc.) ──────────────────
pool.on('error', (err, client) => {
  logger.error({
    message: 'Unexpected DB pool client error',
    error: err.message,
    stack: err.stack,
  });
});

pool.on('connect', () => {
  logger.debug({ message: 'New DB client connected', service: 'transaction-service' });
});

pool.on('remove', () => {
  logger.debug({ message: 'DB client removed from pool', service: 'transaction-service' });
});

// ─── Verified connect with retry (called in app.js startup) ──────────────────
async function connect(retries = 5, delayMs = 2000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const client = await pool.connect();
      await client.query('SELECT 1');
      client.release();
      logger.info({
        message: 'Database connection established',
        service: 'transaction-service',
        attempt,
      });
      return;
    } catch (err) {
      logger.warn({
        message: `DB connection attempt ${attempt}/${retries} failed`,
        error: err.message,
      });
      if (attempt === retries) {
        logger.error({ message: 'Could not connect to database — aborting', error: err.message });
        throw err;
      }
      await new Promise((res) => setTimeout(res, delayMs * attempt));
    }
  }
}

// ─── Graceful shutdown ────────────────────────────────────────────────────────
async function disconnect() {
  await pool.end();
  logger.info({ message: 'DB pool closed', service: 'transaction-service' });
}

// ─── Health check (used by /health/ready) ────────────────────────────────────
async function ping() {
  const client = await pool.connect();
  try {
    await client.query('SELECT 1');
  } finally {
    client.release();
  }
}

module.exports = { pool, connect, disconnect, ping, query: pool.query.bind(pool) };