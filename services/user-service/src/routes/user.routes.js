const { Router } = require('express');
const { z } = require('zod');
const jwt = require('jsonwebtoken');
const controller = require('../controllers/user.controller');

const router = Router();

// Inline JWT guard (no shared dep needed for this simple check)
const requireAuth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Missing token', code: 'UNAUTHORIZED' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token', code: 'UNAUTHORIZED' });
  }
};

const UpdateSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName:  z.string().min(1).max(50).optional(),
}).refine((d) => d.firstName || d.lastName, { message: 'At least one field required' });

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return res.status(422).json({
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      fields: result.error.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
    });
  }
  req.body = result.data;
  next();
};

router.use(requireAuth);
router.get('/',    controller.getMe);
router.patch('/',  validate(UpdateSchema), controller.updateMe);
router.delete('/', controller.deleteMe);

module.exports = router;