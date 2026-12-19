import { z } from 'zod';
import { todayISO } from '../../shared/utils/date.js';
import { isoDate, month, objectId, optionalText, paise } from '../../shared/validation/common.js';
import { personName } from '../auth/index.js';
import { PAYMENT_MODES } from '../tenancies/index.js';

/** POST /api/payments */
export const recordPaymentSchema = z.object({
  tenancy: objectId,
  amount: paise('Amount').min(100, 'Amount must be at least ₹1'),
  paidOn: isoDate('Payment date').refine((iso) => iso <= todayISO(), 'Payment date cannot be in the future'),
  mode: z.enum(PAYMENT_MODES, { error: 'Choose cash or UPI' }),
  note: optionalText('Note', { max: 100 }).default(''),
  // Who took the money (e.g. your father). Left out: the person logged in.
  receivedByName: personName.optional(),
});

/** GET /api/payments?month=2026-12 : payments received in that month. */
export const listPaymentsQuery = z.object({
  month: month('Month'),
});

/** GET /api/payments/ledger/:tenancyId */
export const ledgerParams = z.object({ tenancyId: objectId });
