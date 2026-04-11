 const { Router } = require('express');
const { z } = require('zod');
const jwt = require('jsonwebtoken');
const ctrl = require('../controllers/transaction.controller');

const router = Router();

const requireAuth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Missing token', code: 'UNAUTHORIZED' });
  try { req.user = jwt.verify(token, process.env.JWT_SECRET); next(); }
  catch { res.status(401).json({ error: 'Invalid token', code: 'UNAUTHORIZED' }); }
};

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return res.status(422).json({
      error: 'Validation failed', code: 'VALIDATION_ERROR',
      fields: result.error.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
    });
  }
  req.body = result.data;
  next();
};

const CreateSchema = z.object({
  accountId:   z.string().uuid(),
  amount:      z.number().positive(),
  type:        z.enum(['income', 'expense']),
  description: z.string().max(255).optional(),
  date:        z.string().datetime().optional(),
  categoryId:  z.string().uuid().optional(),
});

router.use(requireAuth);
router.get('/account/:accountId', ctrl.list);
router.post('/',                  validate(CreateSchema), ctrl.create);
router.get('/:id',                ctrl.getOne);
router.delete('/:id',             ctrl.remove);

module.exports = router;