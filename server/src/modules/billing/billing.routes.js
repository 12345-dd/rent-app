import { Router } from 'express';
import { validate } from '../../shared/http/validate.js';
import { idParams } from '../../shared/validation/common.js';
import * as controller from './billing.controller.js';
import { billingRequestSchema, listBillsQuery, sheetQuery } from './billing.validators.js';

/** /api/billing: the monthly billing screen */
export const billingRouter = Router();

billingRouter.get('/sheet', validate(sheetQuery, 'query'), controller.sheet);
billingRouter.get('/overdue', controller.overdue);
billingRouter.post('/preview', validate(billingRequestSchema), controller.preview);
billingRouter.post('/generate', validate(billingRequestSchema), controller.generate);

/** /api/bills */
export const billsRouter = Router();

billsRouter.get('/', validate(listBillsQuery, 'query'), controller.list);
billsRouter.get('/:id', validate(idParams, 'params'), controller.get);
billsRouter.delete('/:id', validate(idParams, 'params'), controller.remove);
