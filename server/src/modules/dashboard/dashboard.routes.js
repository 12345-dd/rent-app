import { Router } from 'express';
import * as controller from './dashboard.controller.js';

/** /api/dashboard: the home screen's figures. */
export const dashboardRouter = Router();

dashboardRouter.get('/', controller.get);
