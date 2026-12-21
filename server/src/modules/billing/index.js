/**
 * Public API of the billing module (meter readings, monthly bills).
 * Other modules and the app import only from this file.
 */
import { registerTenancyStartGuard } from '../tenancies/index.js';
import { assertTenancyHasNoBills } from './billing.service.js';

// A family's start date can't move once they have bills (see tenancies.service).
registerTenancyStartGuard(assertTenancyHasNoBills);

export { billingRouter, billsRouter } from './billing.routes.js';
// Used by payments (the ledger and the "next bill" line).
export {
  listBillsOfTenancies,
  registerBillDeleteGuard,
  registerPaidBillRecorder,
  sumBillsDueByMonth,
  tenanciesWithBillsDueIn,
} from './billing.service.js';
export { nextBill } from './billing.calc.js';
// Used by move-out (the final bills).
export { getBillingPosition, saveFinalBills } from './billing.service.js';
export { billingPeriod, billTotal, partialRentLine, periodLabel, rentLine, submeterLine } from './billing.calc.js';
