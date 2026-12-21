import { z } from 'zod';
import { addMonths, currentMonth, monthLabel } from '../../shared/utils/date.js';
import { month, objectId, paise, text } from '../../shared/validation/common.js';

/**
 * Rent is paid in arrears, so a month is billed only after it ends: the
 * December bill is made from 1 January and paid by the due day in January.
 */
const billingMonth = month('Month').refine((m) => m < currentMonth(), {
  error: (issue) =>
    `Bills for ${monthLabel(issue.input)} can be made after the month ends, from 1 ${monthLabel(addMonths(issue.input, 1))}`,
});

/** An extra charge such as cleaning or a repair: a name and an amount. */
const extraLine = z.object({
  label: text('Charge name', { max: 40 }),
  amount: paise('Amount').min(100, 'Amount must be at least ₹1'),
});

/** GET /api/billing/sheet?house=…&month=… : who can be billed. */
export const sheetQuery = z.object({
  house: objectId,
  month: billingMonth,
});

/**
 * POST /api/billing/preview and /api/billing/generate (same body).
 * The server works out every amount itself; the browser only sends what a
 * person typed: readings, the shared bill, and extra charges.
 */
export const billingRequestSchema = z.object({
  house: objectId,
  month: billingMonth,
  // Rooms with their own meter (submeter houses, and "own meter" rooms in a
  // shared house): this month's reading for each tenancy being billed, and the
  // last reading, typed only when the app doesn't know it yet (it is ignored
  // when the app has one).
  readings: z
    .array(
      z.object({
        tenancy: objectId,
        reading: z
          .number({ error: 'Meter reading is required' })
          .int('Meter reading must be a whole number')
          .min(0, 'Meter reading cannot be negative')
          .max(10_000_000, 'Meter reading looks wrong'),
        previous: z
          .number({ error: 'Last reading is required' })
          .int('Last reading must be a whole number')
          .min(0, 'Last reading cannot be negative')
          .max(10_000_000, 'Last reading looks wrong')
          .nullable()
          .default(null),
      }),
    )
    .max(100)
    .default([]),
  // Shared-electricity houses: the main meter's reading now and how to split
  // its bill. The reading may be left out when this month's main reading was
  // already saved with earlier bills (it is reused). `previous` is the last
  // main reading, typed only when the app doesn't know it yet.
  shared: z
    .object({
      previous: z
          .number({ error: 'Last main meter reading is required' })
          .int('Last main meter reading must be a whole number')
          .min(0, 'Last main meter reading cannot be negative')
          .max(10_000_000, 'Last main meter reading looks wrong')
        .nullable()
        .default(null),
      reading: z
        .number({ error: 'Main meter reading is required' })
        .int('Main meter reading must be a whole number')
        .min(0, 'Main meter reading cannot be negative')
        .max(10_000_000, 'Main meter reading looks wrong')
        .nullable()
        .default(null),
      splitBy: z.enum(['room', 'people'], { error: 'Split by room or by people' }),
    })
    .nullable()
    .default(null),
  // Existing families billed for the month before their app start: was that
  // month's bill already paid (before the app)? Paid ones get a payment too.
  catchUp: z
    .array(z.object({ tenancy: objectId, paid: z.boolean({ error: 'Choose paid or not paid' }) }))
    .max(100)
    .default([]),
  // Families who can be billed but are skipped this time: no bill for them now.
  skip: z.array(objectId).max(100).default([]),
  // Added to every bill in this batch, e.g. cleaning ₹100.
  extras: z.array(extraLine).max(10, 'At most 10 extra charges').default([]),
  // Added to one tenancy's bill only.
  roomExtras: z
    .array(extraLine.extend({ tenancy: objectId }))
    .max(100)
    .default([]),
});

/** GET /api/bills?month=…&house=… */
export const listBillsQuery = z.object({
  month: month('Month'),
  house: objectId.optional(),
});
