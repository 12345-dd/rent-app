import { Router } from 'express';
import { validate } from '../../shared/http/validate.js';
import * as controller from './dashboard.controller.js';
import { reportQuery } from './dashboard.validators.js';

/** /api/dashboard: the home screen's figures. */
export const dashboardRouter = Router();

dashboardRouter.get('/', controller.get);
// The month-end report (who paid, who still owes), printed or saved as a PDF.
dashboardRouter.get('/report', validate(reportQuery, 'query'), controller.report);
