const userService = require('../services/user.service');

const getMe = async (req, res, next) => {
  try {
    const user = await userService.getById(req.user.sub);
    if (!user) return res.status(404).json({ error: 'User not found', code: 'NOT_FOUND' });
    res.json({ data: user });
  } catch (err) { next(err); }
};

const updateMe = async (req, res, next) => {
  try {
    const user = await userService.updateProfile(req.user.sub, req.body);
    res.json({ data: user });
  } catch (err) { next(err); }
};

const deleteMe = async (req, res, next) => {
  try {
    await userService.deleteAccount(req.user.sub);
    res.status(204).end();
  } catch (err) { next(err); }
};

module.exports = { getMe, updateMe, deleteMe };