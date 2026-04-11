const service = require('../services/budget.service');

const list = async (req, res, next) => {
  try {
    const budgets = await service.listByUser(req.user.sub);
    res.json({ data: budgets });
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const budget = await service.create({ userId: req.user.sub, ...req.body });
    res.status(201).json({ data: budget });
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const budget = await service.getById(req.params.id, req.user.sub);
    res.json({ data: budget });
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const budget = await service.update(req.params.id, req.user.sub, req.body);
    res.json({ data: budget });
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await service.remove(req.params.id, req.user.sub);
    res.status(204).end();
  } catch (err) { next(err); }
};

module.exports = { list, create, getOne, update, remove };