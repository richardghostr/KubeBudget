 const db = require('../config/db');
const { publish, budgetsExceeded } = require('../config/rabbitmq');
const { budgetsExceeded: budgetMetric } = require('../config/metrics');

// ─── CRUD ────────────────────────────────────────────────────────────────────

async function listByUser(userId) {
  const { rows } = await db.query(
    `SELECT * FROM budgets WHERE user_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`,
    [userId]
  );
  return rows;
}

async function create({ userId, name, limitAmount, period, startDate, endDate }) {
  const existing = await db.query(
    `SELECT id FROM budgets WHERE user_id = $1 AND period = $2 AND is_active = true AND deleted_at IS NULL`,
    [userId, period]
  );
  if (existing.rows.length) {
    const err = new Error(`Active ${period} budget already exists`);
    err.statusCode = 409; err.code = 'CONFLICT'; err.isOperational = true;
    throw err;
  }

  const { rows } = await db.query(
    `INSERT INTO budgets (id, user_id, name, limit_amount, period, start_date, end_date, is_active)
     VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, true) RETURNING *`,
    [userId, name, limitAmount, period, startDate || null, endDate || null]
  );
  return rows[0];
}

async function getById(id, userId) {
  const { rows } = await db.query(
    `SELECT * FROM budgets WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL`,
    [id, userId]
  );
  const budget = rows[0];
  if (!budget) {
    const err = new Error('Budget not found');
    err.statusCode = 404; err.code = 'NOT_FOUND'; err.isOperational = true;
    throw err;
  }
  return budget;
}

async function update(id, userId, data) {
  await getById(id, userId); // ownership check
  const fields = [];
  const values = [];
  let i = 1;
  if (data.name        !== undefined) { fields.push(`name = $${i++}`);         values.push(data.name); }
  if (data.limitAmount !== undefined) { fields.push(`limit_amount = $${i++}`); values.push(data.limitAmount); }
  if (!fields.length) return getById(id, userId);
  values.push(id);
  const { rows } = await db.query(
    `UPDATE budgets SET ${fields.join(', ')}, updated_at = NOW() WHERE id = $${i} RETURNING *`,
    values
  );
  return rows[0];
}

async function remove(id, userId) {
  await getById(id, userId);
  await db.query(`UPDATE budgets SET deleted_at = NOW() WHERE id = $1`, [id]);
}

// ─── Event handler: transaction.created ──────────────────────────────────────

async function handleTransactionCreated({ userId, amount, type, categoryId }) {
  if (type !== 'expense') return; // only expenses count against budget

  const { rows: budgets } = await db.query(
    `SELECT b.*, bc.id AS cat_id, bc.allocated_amount, bc.spent_amount
     FROM budgets b
     LEFT JOIN budget_categories bc ON bc.budget_id = b.id AND bc.category_id = $2
     WHERE b.user_id = $1 AND b.is_active = true AND b.deleted_at IS NULL`,
    [userId, categoryId || null]
  );

  for (const budget of budgets) {
    const newSpent = parseFloat(budget.spent_amount || 0) + parseFloat(amount);
    const limit    = parseFloat(budget.allocated_amount || budget.limit_amount);

    await db.query(
      `UPDATE budgets SET spent_amount = COALESCE(spent_amount, 0) + $1 WHERE id = $2`,
      [amount, budget.id]
    );

    if (newSpent >= limit) {
      budgetMetric.inc();
      await publish('budget.exceeded', {
        budgetId: budget.id,
        userId,
        spent: newSpent,
        limit,
        overage: newSpent - limit,
      });
    }
  }
}

module.exports = { listByUser, create, getById, update, remove, handleTransactionCreated };