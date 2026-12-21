import { z } from 'zod';
import { currentMonth } from '../../shared/utils/date.js';
import { month } from '../../shared/validation/common.js';

/** GET /api/dashboard/report?month=2026-12: this month or an earlier one. */
export const reportQuery = z.object({
  month: month('Month').refine((m) => m <= currentMonth(), 'The report can be for this month or an earlier one'),
});
