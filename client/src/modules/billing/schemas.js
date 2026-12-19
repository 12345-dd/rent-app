import { z } from 'zod';
import { parseRupees } from '../../shared/utils/money';
import { rupeesField } from '../../shared/validation/money';

// Same rules as server/src/modules/billing/billing.validators.js.
// The server recalculates every amount; the form only checks what was typed.

const extraSchema = z.object({
  label: z.string().trim().min(1, 'Enter a name, e.g. Cleaning').max(40, 'Too long'),
  amount: rupeesField('amount', { min: 100 }),
});

/** A meter reading typed as text -> whole number. */
const readingField = z.string().transform((value, ctx) => {
  const text = value.trim();
  if (text === '') {
    ctx.addIssue({ code: 'custom', message: "Enter this month's reading" });
    return z.NEVER;
  }
  if (!/^\d+$/.test(text)) {
    ctx.addIssue({ code: 'custom', message: 'Enter the reading as a whole number' });
    return z.NEVER;
  }
  return Number(text);
});

/**
 * One row per room being billed. `previous` is not typed; it comes from the
 * server and is kept in the form so the reading can be checked against it.
 */
export function billingFormSchema({ hasSubmeter, hasShared, hasMainMeter }) {
  const row = z
    .object({
      tenancy: z.string(),
      previous: z.number().nullable(),
      reading: hasSubmeter ? readingField : z.string(),
      // Shared-meter houses: a room with its own meter types that meter's bill.
      ownMeter: z.boolean(),
      ownBill: z.string(),
      extras: z.array(extraSchema).max(5, 'At most 5 charges per room'),
    })
    .refine((r) => !hasSubmeter || r.previous === null || r.reading >= r.previous, {
      path: ['reading'],
      message: 'Less than the previous reading. Check the meter.',
    })
    .superRefine((r, ctx) => {
      if (!hasShared || !r.ownMeter) return;
      const text = r.ownBill.trim();
      if (text === '') ctx.addIssue({ code: 'custom', path: ['ownBill'], message: "Enter this meter's bill" });
      else if (parseRupees(text) === null) {
        ctx.addIssue({ code: 'custom', path: ['ownBill'], message: 'Enter an amount like 850 or 850.50' });
      }
    });

  return z.object({
    rows: z.array(row),
    // Only needed when some rooms are on the main meter.
    sharedAmount: hasMainMeter ? rupeesField('main electricity bill', { min: 100 }) : z.string(),
    splitBy: z.enum(['room', 'people']),
    extras: z.array(extraSchema).max(10, 'At most 10 charges'),
  });
}

export function billingDefaults(billable) {
  return {
    rows: billable.map((row) => ({
      tenancy: row.tenancy,
      previous: row.previousReading,
      reading: '',
      ownMeter: Boolean(row.room.ownMeter),
      ownBill: '',
      extras: [],
    })),
    sharedAmount: '',
    splitBy: 'room',
    extras: [],
  };
}

/** Validated form -> the body POST /billing/preview and /billing/generate expect. */
export function toBillingPayload(data, { house, month, hasSubmeter, hasShared, hasMainMeter }) {
  return {
    house,
    month,
    readings: hasSubmeter ? data.rows.map((r) => ({ tenancy: r.tenancy, reading: r.reading })) : [],
    shared: hasMainMeter ? { amount: data.sharedAmount, splitBy: data.splitBy } : null,
    ownMeterBills: hasShared
      ? data.rows.filter((r) => r.ownMeter).map((r) => ({ tenancy: r.tenancy, amount: parseRupees(r.ownBill.trim()) }))
      : [],
    extras: data.extras,
    roomExtras: data.rows.flatMap((r) => r.extras.map((extra) => ({ ...extra, tenancy: r.tenancy }))),
  };
}
