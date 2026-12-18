import { Router } from 'express';
import { validate } from '../../shared/http/validate.js';
import { idParams } from '../../shared/validation/common.js';
import * as houses from './houses.controller.js';
import * as rooms from './rooms.controller.js';
import {
  createHouseSchema,
  createRoomSchema,
  updateHouseSchema,
  updateRoomSchema,
} from './houses.validators.js';

/** /api/houses */
export const housesRouter = Router();

housesRouter.get('/', houses.list);
housesRouter.post('/', validate(createHouseSchema), houses.create);
housesRouter.get('/:id', validate(idParams, 'params'), houses.get);
housesRouter.patch('/:id', validate(idParams, 'params'), validate(updateHouseSchema), houses.update);
housesRouter.delete('/:id', validate(idParams, 'params'), houses.remove);
housesRouter.get('/:id/rooms', validate(idParams, 'params'), houses.listRooms);

/** /api/rooms */
export const roomsRouter = Router();

roomsRouter.post('/', validate(createRoomSchema), rooms.create);
roomsRouter.patch('/:id', validate(idParams, 'params'), validate(updateRoomSchema), rooms.update);
