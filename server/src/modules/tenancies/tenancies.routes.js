import { Router } from 'express';
import { validate } from '../../shared/http/validate.js';
import { idParams } from '../../shared/validation/common.js';
import * as controller from './tenancies.controller.js';
import { listTenanciesQuery, moveInSchema, noticeSchema, updateTenancySchema, updateTenantSchema } from './tenancies.validators.js';

/** /api/tenancies */
export const tenanciesRouter = Router();

tenanciesRouter.post('/move-in', validate(moveInSchema), controller.moveIn);
tenanciesRouter.get('/', validate(listTenanciesQuery, 'query'), controller.list);
tenanciesRouter.get('/:id', validate(idParams, 'params'), controller.get);
tenanciesRouter.patch('/:id', validate(idParams, 'params'), validate(updateTenancySchema), controller.updateTenancy);
tenanciesRouter.post('/:id/notice', validate(idParams, 'params'), validate(noticeSchema), controller.giveNotice);
tenanciesRouter.delete('/:id/notice', validate(idParams, 'params'), controller.cancelNotice);

/** /api/tenants (the family's details, shared by all their tenancies) */
export const tenantsRouter = Router();

tenantsRouter.patch('/:id', validate(idParams, 'params'), validate(updateTenantSchema), controller.updateTenant);
