const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { ConflictError, UnauthorizedError, NotFoundError } = require('../middleware/error');

const SALT_ROUNDS = 12;

// ─── Register ────────────────────────────────────────────────────────────────

async function register({ email, password, firstName, lastName }) {
  const existing = await db.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length) throw new ConflictError('Email already in use');

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const { rows } = await db.query(
    `INSERT INTO users (id, email, password_hash, first_name, last_name)
     VALUES (gen_random_uuid(), $1, $2, $3, $4)
     RETURNING id, email, first_name, last_name, created_at`,
    [email, passwordHash, firstName, lastName]
  );

  return rows[0];
}

// ─── Login ───────────────────────────────────────────────────────────────────

async function login({ email, password }) {
  const { rows } = await db.query(
    'SELECT * FROM users WHERE email = $1',
    [email]
  );
  const user = rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new UnauthorizedError('Invalid credentials');
  }

  return _generateTokens(user);
}

// ─── Refresh token ───────────────────────────────────────────────────────────

async function refresh(refreshToken) {
  let payload;
  try {
    payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch {
    throw new UnauthorizedError('Invalid refresh token');
  }

  const { rows } = await db.query(
    'SELECT * FROM users WHERE id = $1',
    [payload.sub]
  );
  if (!rows[0]) throw new NotFoundError('User not found');

  return _generateTokens(rows[0]);
}

// ─── Private helpers ─────────────────────────────────────────────────────────

function _generateTokens(user) {
  const payload = { sub: user.id, email: user.email };

  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  });

  const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  });

  return { accessToken, refreshToken };
}

module.exports = { register, login, refresh };