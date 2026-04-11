 const service = require('../services/transaction.service');
const { transactionsCreated } = require('../config/metrics');

const list = async (req, res, next) => {
  try {
    const { accountId } = req.params;
    const txs = await service.listByAccount(accountId, req.user.sub);
    res.json({ data: txs });
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const tx = await service.create({ ...req.body, userId: req.user.sub });
    transactionsCreated.inc({ type: tx.type });
    res.status(201).json({ data: tx });
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const tx = await service.getById(req.params.id, req.user.sub);
    if (!tx) return res.status(404).json({ error: 'Transaction not found', code: 'NOT_FOUND' });
    res.json({ data: tx });
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    const deleted = await service.remove(req.params.id, req.user.sub);
    if (!deleted) return res.status(404).json({ error: 'Transaction not found', code: 'NOT_FOUND' });
    res.status(204).end();
  } catch (err) { next(err); }
};

module.exports = { list, create, getOne, remove };