import { Router } from 'express';
import { validate } from '../../shared/http/validate.js';
import { idParams } from '../../shared/validation/common.js';
import * as controller from './moveout.controller.js';
import { moveOutSchema, settlementInputSchema } from './moveout.validators.js';

/** Mounted at /api/tenancies, next to the tenancies routes. */
export const moveOutRouter = Router();

moveOutRouter.post('/:id/settlement-preview', validate(idParams, 'params'), validate(settlementInputSchema), controller.preview);
moveOutRouter.post('/:id/move-out', validate(idParams, 'params'), validate(moveOutSchema), controller.moveOut);
