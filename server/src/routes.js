import { Router } from 'express';
import { authRouter, requireAuth } from './modules/auth/index.js';
import { housesRouter, roomsRouter } from './modules/houses/index.js';
import { billingRouter, billsRouter } from './modules/billing/index.js';
import { tenanciesRouter, tenantsRouter } from './modules/tenancies/index.js';
import { paymentsRouter } from './modules/payments/index.js';
import { dashboardRouter } from './modules/dashboard/index.js';
import { moveOutRouter } from './modules/moveout/index.js';
import { health } from './shared/http/health.js';

/**
 * Every module's routes are mounted here, under /api.
 */
const router = Router();

// Public: the health check (for UptimeRobot) and login (/auth/me checks the token itself).
router.get('/health', health);
router.use('/auth', authRouter);

// Everything mounted below this line requires a valid token.
// Putting auth here, instead of on each route, means a new route can't be
// left unprotected by forgetting to add the middleware.
router.use(requireAuth);

router.use('/houses', housesRouter);
router.use('/rooms', roomsRouter);
router.use('/tenancies', tenanciesRouter);
router.use('/tenancies', moveOutRouter); // /:id/settlement-preview, /:id/move-out
router.use('/tenants', tenantsRouter);
router.use('/billing', billingRouter);
router.use('/bills', billsRouter);
router.use('/payments', paymentsRouter);
router.use('/dashboard', dashboardRouter);

export default router;
