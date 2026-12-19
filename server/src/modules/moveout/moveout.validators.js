import { z } from 'zod';
import { todayISO } from '../../shared/utils/date.js';
import { isoDate, paise, text } from '../../shared/validation/common.js';
import { PAYMENT_MODES } from '../tenancies/index.js';

const deduction = z.object({
  reason: text('Reason', { max: 60 }),
  amount: paise('Deduction').min(100, 'A deduction must be at least ₹1'),
});

/**
 * POST /tenancies/:id/settlement-preview: what the settlement would be.
 * (A POST, not the GET in the original plan, because it needs a body:
 * the move-out day, the final reading and the deductions.)
 */
export const settlementInputSchema = z.object({
  moveOutDate: isoDate('Move-out date').refine((iso) => iso <= todayISO(), 'The move-out date cannot be in the future'),
  // Houses with room meters only.
  finalMeterReading: z
    .number({ error: 'Final meter reading must be a number' })
    .int('Meter reading must be a whole number')
    .min(0, 'Meter reading cannot be negative')
    .nullable()
    .default(null),
  // Houses with one shared meter only: this family's share of the last bill.
  electricityAmount: paise('Electricity').default(0),
  deductions: z.array(deduction).max(10, 'At most 10 deductions').default([]),
});

/** POST /tenancies/:id/move-out: the same, plus how the refund was paid. */
export const moveOutSchema = settlementInputSchema.extend({
  // The refund the person saw in the preview. If it no longer matches (a
  // payment was added in between), the move-out is refused instead of
  // settling an amount nobody checked.
  expectedRefund: z.number({ error: 'Refund is required' }).int(),
  refundMode: z.enum(PAYMENT_MODES, { error: 'Choose cash or UPI' }).nullable().default(null),
  refundedOn: isoDate('Refund date')
    .refine((iso) => iso <= todayISO(), 'The refund date cannot be in the future')
    .nullable()
    .default(null),
});
