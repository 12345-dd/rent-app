import { Router } from 'express';
import { jsonWithOptionalFile } from '../../shared/http/upload.js';
import { validate } from '../../shared/http/validate.js';
import { idParams } from '../../shared/validation/common.js';
import * as controller from './tenancies.controller.js';
import { listTenanciesQuery, moveInSchema, updateTenancySchema, updateTenantSchema } from './tenancies.validators.js';

/** /api/tenancies */
export const tenanciesRouter = Router();

// JSON, or multipart with the JSON in a "data" field plus an "idPhoto" file.
tenanciesRouter.post('/move-in', jsonWithOptionalFile('idPhoto'), validate(moveInSchema), controller.moveIn);
tenanciesRouter.get('/', validate(listTenanciesQuery, 'query'), controller.list);
tenanciesRouter.get('/:id', validate(idParams, 'params'), controller.get);
tenanciesRouter.patch('/:id', validate(idParams, 'params'), validate(updateTenancySchema), controller.updateTenancy);

/** /api/tenants (the family's details, shared by all their tenancies) */
export const tenantsRouter = Router();

tenantsRouter.patch(
  '/:id',
  validate(idParams, 'params'),
  jsonWithOptionalFile('idPhoto'),
  validate(updateTenantSchema),
  controller.updateTenant,
);
tenantsRouter.get('/:id/id-proof', validate(idParams, 'params'), controller.idProof);
