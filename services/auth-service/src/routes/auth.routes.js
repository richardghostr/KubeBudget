const { Router } = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const controller = require('../controllers/auth.controller');

const router = Router();

const RegisterSchema = z.object({
  email:     z.string().email(),
  password:  z.string().min(8).max(128),
  firstName: z.string().min(1).max(50),
  lastName:  z.string().min(1).max(50),
});

const LoginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
});

const RefreshSchema = z.object({
  refreshToken: z.string().min(1),
});

router.post('/register', validate(RegisterSchema), controller.register);
router.post('/login',    validate(LoginSchema),    controller.login);
router.post('/refresh',  validate(RefreshSchema),  controller.refresh);

module.exports = router;