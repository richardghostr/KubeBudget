const db = require('../config/db');

const ALLOWED_UPDATE_FIELDS = ['first_name', 'last_name'];

async function getById(id) {
  const { rows } = await db.query(
    'SELECT id, email, first_name, last_name, created_at, updated_at FROM users WHERE id = $1',
    [id]
  );
  return rows[0] ?? null;
}

async function updateProfile(id, data) {
  const fields = [];
  const values = [];
  let i = 1;

  if (data.firstName !== undefined) { fields.push(`first_name = $${i++}`); values.push(data.firstName); }
  if (data.lastName  !== undefined) { fields.push(`last_name = $${i++}`);  values.push(data.lastName); }
  if (!fields.length) return getById(id);

  values.push(id);
  const { rows } = await db.query(
    `UPDATE users SET ${fields.join(', ')}, updated_at = NOW() WHERE id = $${i} RETURNING id, email, first_name, last_name, updated_at`,
    values
  );
  return rows[0] ?? null;
}

async function deleteAccount(id) {
  await db.query('DELETE FROM users WHERE id = $1', [id]);
}

module.exports = { getById, updateProfile, deleteAccount };