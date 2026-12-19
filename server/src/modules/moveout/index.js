/**
 * Public API of the move-out module: the final bills, the deposit
 * settlement and closing the tenancy.
 *
 * It is its own module because it needs billing, payments, tenancies and
 * houses together. Inside tenancies it would create a circle (billing and
 * payments already import tenancies).
 */
import { registerBillDeleteGuard } from '../billing/index.js';
import { assertTenancyNotSettled } from './moveout.service.js';

// Bills of a family that has moved out stay (see billing.service deleteBill).
registerBillDeleteGuard(assertTenancyNotSettled);

export { moveOutRouter } from './moveout.routes.js';
