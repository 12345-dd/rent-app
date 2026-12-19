/**
 * Public API of the payments module (payments and each family's ledger).
 * Other modules and the app import only from this file.
 */
import { registerBillDeleteGuard } from '../billing/index.js';
import { assertNothingPaidToward } from './payments.service.js';

// A bill that money was paid toward can't be deleted (see billing.service).
registerBillDeleteGuard(assertNothingPaidToward);

export { paymentsRouter } from './payments.routes.js';
// Used by the dashboard.
export { listRecentPayments, listRentStatus, sumPaymentsByMonth } from './payments.service.js';
// Used by move-out.
export { getAccountBalance } from './payments.service.js';
