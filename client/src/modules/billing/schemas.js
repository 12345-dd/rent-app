import { z } from 'zod';
import { parseRupees } from '../../shared/utils/money';
import { rupeesField } from '../../shared/validation/money';

// Same rules as server/src/modules/billing/billing.validators.js.
// The server recalculates every amount; the form only checks what was typed.

const extraSchema = z.object({
  label: z.string().trim().min(1, 'Enter a name, e.g. Cleaning').max(40, 'Too long'),
  amount: rupeesField('amount', { min: 100 }),
});

/** "4650" -> 4650; anything else -> null. */
const toReading = (value) => (/^\d+$/.test(String(value).trim()) ? Number(String(value).trim()) : null);

/** Does this form need the main meter's bill? Only if a family being billed is on the main meter. */
export const needsMainBill = (rows, hasShared) => hasShared && rows.some((r) => r.include && !r.ownMeter);

/**
 * One row per family who can be billed. `include` is the "Make bill" switch:
 * a family switched off is skipped this time, and nothing is checked for them.
 * `previous` is not typed; it comes from the server and is kept in the form
 * so the reading can be checked against it.
 */
export function billingFormSchema({ hasSubmeter, hasShared }) {
  const row = z
    .object({
      tenancy: z.string(),
      include: z.boolean(),
      // Existing family billed for the month before their app start: was it paid already?
      catchUp: z.boolean(),
      paid: z.string(),
      previous: z.number().nullable(),
      reading: z.string(),
      // Shared-meter houses: a room with its own meter types that meter's bill.
      ownMeter: z.boolean(),
      ownBill: z.string(),
      // Checked below, and only for a family being billed.
      extras: z.array(z.object({ label: z.string(), amount: z.string() })).max(5, 'At most 5 charges per room'),
    })
    .superRefine((r, ctx) => {
      if (!r.include) return;
      if (r.catchUp && r.paid !== 'yes' && r.paid !== 'no') {
        ctx.addIssue({ code: 'custom', path: ['paid'], message: 'Choose Already paid or Not paid yet' });
      }
      r.extras.forEach((extra, i) => {
        const check = extraSchema.safeParse(extra);
        for (const issue of check.success ? [] : check.error.issues) {
          ctx.addIssue({ code: 'custom', path: ['extras', i, ...issue.path], message: issue.message });
        }
      });
      // No reading for a catch-up month: the app has no reading from before it started.
      if (hasSubmeter && !r.catchUp) {
        const reading = toReading(r.reading);
        if (r.reading.trim() === '') ctx.addIssue({ code: 'custom', path: ['reading'], message: "Enter this month's reading" });
        else if (reading === null) {
          ctx.addIssue({ code: 'custom', path: ['reading'], message: 'Enter the reading as a whole number' });
        } else if (r.previous !== null && reading < r.previous) {
          ctx.addIssue({ code: 'custom', path: ['reading'], message: 'Less than the previous reading. Check the meter.' });
        }
      }
      if (hasShared && r.ownMeter) {
        const text = r.ownBill.trim();
        if (text === '') ctx.addIssue({ code: 'custom', path: ['ownBill'], message: "Enter this meter's bill" });
        else if (parseRupees(text) === null) {
          ctx.addIssue({ code: 'custom', path: ['ownBill'], message: 'Enter an amount like 850 or 850.50' });
        }
      }
    });

  return z
    .object({
      rows: z.array(row),
      sharedAmount: z.string(),
      splitBy: z.enum(['room', 'people']),
      extras: z.array(extraSchema).max(10, 'At most 10 charges'),
    })
    .superRefine((data, ctx) => {
      if (!data.rows.some((r) => r.include)) {
        ctx.addIssue({ code: 'custom', path: ['noneIncluded'], message: 'Choose at least one family to bill' });
      }
      // The main bill is needed only when someone on the main meter is being billed.
      if (needsMainBill(data.rows, hasShared)) {
        const check = rupeesField('main electricity bill', { min: 100 }).safeParse(data.sharedAmount);
        if (!check.success) ctx.addIssue({ code: 'custom', path: ['sharedAmount'], message: check.error.issues[0].message });
      }
    });
}

export function billingDefaults(billable) {
  return {
    rows: billable.map((row) => ({
      tenancy: row.tenancy,
      include: true,
      catchUp: Boolean(row.catchUp),
      paid: '',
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
export function toBillingPayload(data, { house, month, hasSubmeter, hasShared }) {
  const billed = data.rows.filter((r) => r.include);
  return {
    house,
    month,
    readings: hasSubmeter ? billed.filter((r) => !r.catchUp).map((r) => ({ tenancy: r.tenancy, reading: toReading(r.reading) })) : [],
    shared: needsMainBill(data.rows, hasShared)
      ? { amount: parseRupees(data.sharedAmount.trim()), splitBy: data.splitBy }
      : null,
    ownMeterBills: hasShared
      ? billed.filter((r) => r.ownMeter).map((r) => ({ tenancy: r.tenancy, amount: parseRupees(r.ownBill.trim()) }))
      : [],
    skip: data.rows.filter((r) => !r.include).map((r) => r.tenancy),
    catchUp: billed.filter((r) => r.catchUp).map((r) => ({ tenancy: r.tenancy, paid: r.paid === 'yes' })),
    extras: data.extras,
    roomExtras: billed.flatMap((r) =>
      r.extras.map((extra) => ({ label: extra.label.trim(), amount: parseRupees(extra.amount.trim()), tenancy: r.tenancy })),
    ),
  };
}
