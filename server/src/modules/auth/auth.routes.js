import { Router } from 'express';
import * as authController from './auth.controller.js';
import { requireAuth } from './auth.middleware.js';
import { validate } from '../../shared/http/validate.js';
import { loginSchema } from './auth.validators.js';

const router = Router();

router.post('/login', validate(loginSchema), authController.login);
router.get('/me', requireAuth, authController.me);

export default router;
