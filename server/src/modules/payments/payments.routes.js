import { Router } from 'express';
import { validate } from '../../shared/http/validate.js';
import { idParams } from '../../shared/validation/common.js';
import * as controller from './payments.controller.js';
import { ledgerParams, listPaymentsQuery, recordPaymentSchema } from './payments.validators.js';

/** /api/payments: money received, and each family's rent account (ledger). */
export const paymentsRouter = Router();

paymentsRouter.get('/status', controller.status);
paymentsRouter.get('/ledger/:tenancyId', validate(ledgerParams, 'params'), controller.ledger);
paymentsRouter.get('/', validate(listPaymentsQuery, 'query'), controller.list);
paymentsRouter.post('/', validate(recordPaymentSchema), controller.record);
paymentsRouter.delete('/:id', validate(idParams, 'params'), controller.remove);
