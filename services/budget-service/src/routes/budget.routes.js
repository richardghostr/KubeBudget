const { Router } = require('express');
const { z } = require('zod');
const jwt = require('jsonwebtoken');
const ctrl = require('../controllers/budget.controller');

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
  name:        z.string().min(1).max(100),
  limitAmount: z.number().positive(),
  period:      z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  startDate:   z.string().datetime().optional(),
  endDate:     z.string().datetime().optional(),
});

const UpdateSchema = z.object({
  name:        z.string().min(1).max(100).optional(),
  limitAmount: z.number().positive().optional(),
});

router.use(requireAuth);
router.get('/',     ctrl.list);
router.post('/',    validate(CreateSchema), ctrl.create);
router.get('/:id',  ctrl.getOne);
router.patch('/:id', validate(UpdateSchema), ctrl.update);
router.delete('/:id', ctrl.remove);

module.exports = router;