import { z } from 'zod';
import { todayISO } from '../../shared/utils/date';
import { rupeesField } from '../../shared/validation/money';

// Same rules as server/src/modules/moveout/moveout.validators.js.

const dateField = (label) =>
  z
    .string()
    .refine((d) => d !== '', `Enter the ${label}`)
    .refine((d) => d <= todayISO(), `The ${label} cannot be in the future`);

/** The move-out form. Which electricity field shows depends on the house. */
export function moveOutFormSchema({ hasSubmeter }) {
  return z.object({
    moveOutDate: dateField('move-out date'),
    finalMeterReading: z.string().transform((value, ctx) => {
      if (!hasSubmeter) return null;
      const text = value.trim();
      if (!/^\d+$/.test(text)) {
        ctx.addIssue({ code: 'custom', message: text === '' ? 'Enter the final meter reading' : 'Enter whole units, e.g. 4650' });
        return z.NEVER;
      }
      return Number(text);
    }),
    electricityAmount: rupeesField('electricity amount', { required: false }),
    deductions: z
      .array(
        z.object({
          label: z.string().trim().min(1, 'Enter the reason').max(60, 'At most 60 characters'),
          amount: rupeesField('amount', { min: 100 }),
        }),
      )
      .max(10, 'At most 10 deductions'),
  });
}

/** Leaves on the notice's last day if that has come, otherwise today. */
export function moveOutDefaults(tenancy) {
  const lastDay = tenancy.lastDate?.slice(0, 10);
  return {
    moveOutDate: lastDay && lastDay <= todayISO() ? lastDay : todayISO(),
    finalMeterReading: '',
    electricityAmount: '',
    deductions: [],
  };
}

/** Form values (already validated) -> what the API expects. */
export function toSettlementPayload(data) {
  return {
    moveOutDate: data.moveOutDate,
    finalMeterReading: data.finalMeterReading,
    electricityAmount: data.electricityAmount,
    deductions: data.deductions.map((d) => ({ reason: d.label, amount: d.amount })),
  };
}

/** How the refund was given (only asked when there is something to refund). */
export const refundFormSchema = z.object({
  refundMode: z.enum(['cash', 'upi'], { error: 'Choose cash or UPI' }),
  refundedOn: dateField('refund date'),
});
