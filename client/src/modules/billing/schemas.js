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
export const toReading = (value) => (/^\d+$/.test(String(value).trim()) ? Number(String(value).trim()) : null);

/**
 * A meter's two readings: the last one (known by the app, or typed now) and
 * the one now, which can't be lower. `paths` say where each error goes.
 */
function checkReadings(ctx, { known, lastTyped, now }, paths) {
  let last = known;
  if (known === null) {
    last = toReading(lastTyped);
    if (lastTyped.trim() === '') ctx.addIssue({ code: 'custom', path: paths.last, message: 'Enter the last reading' });
    else if (last === null) ctx.addIssue({ code: 'custom', path: paths.last, message: 'Enter a whole number' });
  }
  const reading = toReading(now);
  if (now.trim() === '') ctx.addIssue({ code: 'custom', path: paths.now, message: 'Enter the reading now' });
  else if (reading === null) ctx.addIssue({ code: 'custom', path: paths.now, message: 'Enter a whole number' });
  else if (last !== null && reading < last) {
    ctx.addIssue({ code: 'custom', path: paths.now, message: 'Less than the last reading. Check the meter.' });
  }
}

/** Does this form need the main meter? Only if a family being billed is on the main meter. */
export const needsMainBill = (rows, hasShared) => hasShared && rows.some((r) => r.include && !r.ownMeter);

/**
 * One row per family who can be billed. `include` is the "Make bill" switch:
 * a family switched off is skipped this time, and nothing is checked for them.
 * `previous` is not typed; it comes from the server and is kept in the form
 * so the reading can be checked against it.
 * `mainReading` (shared houses): { previous, current } main meter readings from
 * the server. When `current` is set, this month's main reading was already
 * taken with earlier bills and is reused, so nothing is typed for it.
 */
export function billingFormSchema({ hasSubmeter, hasShared, mainReading = null }) {
  const row = z
    .object({
      tenancy: z.string(),
      include: z.boolean(),
      // Existing family billed for the month before their app start: was it paid already?
      catchUp: z.boolean(),
      paid: z.string(),
      previous: z.number().nullable(),
      // The last reading, typed only when the app doesn't know it (previous is null).
      lastTyped: z.string(),
      reading: z.string(),
      // Shared-meter houses: this room has its own meter (else it is on the main meter).
      ownMeter: z.boolean(),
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
      // A room with its own meter is read (submeter house, or own-meter room in a
      // shared house). No reading for a catch-up month: the app has no reading from before it started.
      if ((hasSubmeter || (hasShared && r.ownMeter)) && !r.catchUp) {
        checkReadings(ctx, { known: r.previous, lastTyped: r.lastTyped, now: r.reading }, { last: ['lastTyped'], now: ['reading'] });
      }
    });

  return z
    .object({
      rows: z.array(row),
      mainLast: z.string(),
      mainReading: z.string(),
      splitBy: z.enum(['room', 'people']),
      extras: z.array(extraSchema).max(10, 'At most 10 charges'),
    })
    .superRefine((data, ctx) => {
      if (!data.rows.some((r) => r.include)) {
        ctx.addIssue({ code: 'custom', path: ['noneIncluded'], message: 'Choose at least one family to bill' });
      }
      // The main meter is read only when someone on it is being billed, and
      // only if this month's main reading wasn't already taken.
      if (needsMainBill(data.rows, hasShared) && mainReading?.current == null) {
        checkReadings(
          ctx,
          { known: mainReading?.previous ?? null, lastTyped: data.mainLast, now: data.mainReading },
          { last: ['mainLast'], now: ['mainReading'] },
        );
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
      lastTyped: '',
      reading: '',
      ownMeter: Boolean(row.room.ownMeter),
      extras: [],
    })),
    mainLast: '',
    mainReading: '',
    splitBy: 'room',
    extras: [],
  };
}

/** Validated form -> the body POST /billing/preview and /billing/generate expect. */
export function toBillingPayload(data, { house, month, hasSubmeter, hasShared, mainReading = null }) {
  const billed = data.rows.filter((r) => r.include);
  return {
    house,
    month,
    readings: billed
      .filter((r) => (hasSubmeter || (hasShared && r.ownMeter)) && !r.catchUp)
      .map((r) => ({
        tenancy: r.tenancy,
        reading: toReading(r.reading),
        // Sent only when the app has no last reading for this meter.
        previous: r.previous === null ? toReading(r.lastTyped) : null,
      })),
    shared: needsMainBill(data.rows, hasShared)
      ? {
          reading: mainReading?.current == null ? toReading(data.mainReading) : null,
          previous: mainReading?.previous == null ? toReading(data.mainLast) : null,
          splitBy: data.splitBy,
        }
      : null,
    skip: data.rows.filter((r) => !r.include).map((r) => r.tenancy),
    catchUp: billed.filter((r) => r.catchUp).map((r) => ({ tenancy: r.tenancy, paid: r.paid === 'yes' })),
    extras: data.extras,
    roomExtras: billed.flatMap((r) =>
      r.extras.map((extra) => ({ label: extra.label.trim(), amount: parseRupees(extra.amount.trim()), tenancy: r.tenancy })),
    ),
  };
}
