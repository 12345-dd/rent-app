import { z } from 'zod';
import { todayISO } from '../../shared/utils/date';
import { paiseToInput } from '../../shared/utils/money';
import { rupeesField } from '../../shared/validation/money';

// Same rules as server/src/modules/payments/payments.validators.js.
// (The server also checks the date is not before the family's start date.)
export const paymentFormSchema = z.object({
  tenancy: z.string().min(1, 'Choose the family'),
  amount: rupeesField('amount', { min: 100 }),
  paidOn: z
    .string()
    .refine((d) => d !== '', 'Enter the date')
    .refine((d) => d <= todayISO(), 'The date cannot be in the future'),
  mode: z.enum(['cash', 'upi'], { error: 'Choose cash or UPI' }),
  note: z.string().trim().max(100, 'The note can be at most 100 characters'),
  // Same rule as a login name (server: auth.validators.js personName).
  receivedByName: z
    .string()
    .transform((s) => s.trim().replace(/\s+/g, ' '))
    .pipe(
      z
        .string()
        .min(2, 'Enter who received the money')
        .max(40, 'The name can be at most 40 characters')
        .regex(/^[\p{L}\p{M} .'-]+$/u, 'The name can only contain letters and spaces'),
    ),
});

/** Starts with what they owe (if anything), paid today in cash, received by you. */
export function paymentDefaults({ tenancyId = '', owes = 0, receivedByName = '' } = {}) {
  return {
    tenancy: tenancyId,
    amount: owes > 0 ? paiseToInput(owes) : '',
    paidOn: todayISO(),
    mode: 'cash',
    note: '',
    receivedByName,
  };
}
