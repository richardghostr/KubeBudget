 const db = require('../config/db');
const { publish } = require('../config/rabbitmq');

async function listByAccount(accountId, userId) {
  const { rows } = await db.query(
    `SELECT t.* FROM transactions t
     JOIN accounts a ON a.id = t.account_id
     WHERE t.account_id = $1 AND a.user_id = $2
     ORDER BY t.date DESC`,
    [accountId, userId]
  );
  return rows;
}

async function create({ accountId, userId, amount, type, description, date, categoryId }) {
  // Verify account ownership
  const { rows: acct } = await db.query(
    'SELECT id FROM accounts WHERE id = $1 AND user_id = $2',
    [accountId, userId]
  );
  if (!acct.length) {
    const err = new Error('Account not found or access denied');
    err.statusCode = 404; err.code = 'NOT_FOUND'; err.isOperational = true;
    throw err;
  }

  const { rows } = await db.query(
    `INSERT INTO transactions (id, account_id, amount, type, description, date, category_id)
     VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6) RETURNING *`,
    [accountId, amount, type, description, date || new Date(), categoryId || null]
  );
  const tx = rows[0];

  // Emit event so budget-service can update progress
  await publish('transaction.created', { transactionId: tx.id, accountId, userId, amount, type, categoryId });

  return tx;
}

async function getById(id, userId) {
  const { rows } = await db.query(
    `SELECT t.* FROM transactions t
     JOIN accounts a ON a.id = t.account_id
     WHERE t.id = $1 AND a.user_id = $2`,
    [id, userId]
  );
  return rows[0] ?? null;
}

async function remove(id, userId) {
  const tx = await getById(id, userId);
  if (!tx) return false;
  await db.query('DELETE FROM transactions WHERE id = $1', [id]);
  return true;
}

module.exports = { listByAccount, create, getById, remove };