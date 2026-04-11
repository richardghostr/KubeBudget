const authService = require('../services/auth.service');
const { loginAttempts } = require('../config/metrics');

const register = async (req, res, next) => {
  try {
    const user = await authService.register(req.body);
    res.status(201).json({ data: user });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const tokens = await authService.login(req.body);
    loginAttempts.inc({ status: 'success' });
    res.json({ data: tokens });
  } catch (err) {
    loginAttempts.inc({ status: 'failure' });
    next(err);
  }
};

const refresh = async (req, res, next) => {
  try {
    const tokens = await authService.refresh(req.body.refreshToken);
    res.json({ data: tokens });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, refresh };