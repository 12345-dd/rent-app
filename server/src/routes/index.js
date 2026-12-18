import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import authRoutes from './auth.routes.js';

const router = Router();

// Public: only login (and /auth/me, which checks the token itself).
router.use('/auth', authRoutes);

// Everything mounted below this line requires a valid token.
// Putting auth here, instead of on each route, means a new route can't be
// left unprotected by forgetting to add the middleware.
router.use(requireAuth);

// Upcoming steps mount here:
// router.use('/houses', houseRoutes);
// router.use('/rooms', roomRoutes);

export default router;
