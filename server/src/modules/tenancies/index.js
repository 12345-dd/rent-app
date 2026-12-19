/**
 * Public API of the tenancies module (tenants, move-in; later notice and move-out).
 * Other modules and the app import only from this file.
 */
import { registerHouseDeleteGuard } from '../houses/index.js';
import { assertNoTenancyHistory } from './tenancies.service.js';

// A house whose rooms ever had a tenant can't be deleted (see houses.service).
registerHouseDeleteGuard(assertNoTenancyHistory);

export { tenanciesRouter, tenantsRouter } from './tenancies.routes.js';
// Used by billing.
export {
  listOpenTenancies,
  listOpenTenanciesInHouse,
  moveStartEarlier,
  registerTenancyStartGuard,
} from './tenancies.service.js';
// Used by payments and move-out.
export { closeTenancy, getTenancy } from './tenancies.service.js';
export { PAYMENT_MODES } from './tenancy.model.js';
