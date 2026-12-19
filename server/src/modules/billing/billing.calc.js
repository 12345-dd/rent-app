import {
  addMonths,
  daysInMonth,
  monthLabel,
  monthOfISO,
  shortMonthLabel,
} from '../../shared/utils/date.js';
import { formatRupees } from '../../shared/utils/money.js';

/**
 * Pure billing maths: no database, no dates from the clock. Every function
 * gets everything it needs as arguments, so it is easy to unit test (Step 8)
 * and gives the same answer for preview and generate.
 *
 * All money is in paise (whole numbers).
 */

/**
 * First month a tenancy can be billed for: the month of the start date.
 *  - New tenant: pro-rated if they move in after the 1st (see rentLine).
 *  - Existing tenant: full rent for the start month. Their meter reading is the
 *    one from the start of that month. Anything owed from earlier months is in
 *    the opening balance, so the past is never billed again.
 * Rent is paid in arrears: the December bill is paid in January (see dueDateISO).
 */
export function firstBillableMonth({ startISO }) {
  return monthOfISO(startISO);
}

/**
 * The rent line for `month`. Only a new tenant's first month is pro-rated:
 * moving in on the 10th of a 31-day month means paying for 22 of 31 days.
 * Rounded to the nearest paisa.
 */
export function rentLine({ rent, isExisting, startISO, month }) {
  const days = daysInMonth(month);
  const startDay = Number(startISO.slice(8, 10));
  const isFirstPartialMonth = !isExisting && monthOfISO(startISO) === month && startDay > 1;

  if (!isFirstPartialMonth) {
    return { type: 'rent', label: `Rent for ${monthLabel(month)}`, amount: rent };
  }

  const daysStayed = days - startDay + 1;
  return {
    type: 'rent',
    label: `Rent for ${startDay}–${days} ${shortMonthLabel(month)} (${daysStayed} of ${days} days)`,
    amount: Math.round((rent * daysStayed) / days),
  };
}

/**
 * Electricity from a room's own meter: units used × price of one unit.
 * `previous` is null when no earlier reading is known; this reading then
 * only becomes the starting point and nothing is charged.
 */
export function submeterLine({ previous, current, ratePerUnit }) {
  if (previous === null || previous === undefined) {
    return {
      type: 'electricity',
      label: `Electricity: first reading ${current}, nothing to charge yet`,
      amount: 0,
    };
  }
  if (current < previous) {
    throw new RangeError(`Reading ${current} is less than the previous reading ${previous}`);
  }
  const units = current - previous;
  return {
    type: 'electricity',
    label: `Electricity: ${previous} → ${current} = ${units} units × ${formatRupees(ratePerUnit)}`,
    amount: units * ratePerUnit,
  };
}

/**
 * Splits `total` paise in proportion to `weights`, so the parts always add
 * up to exactly `total` (no paisa lost or created by rounding).
 *
 * Each part is first rounded down; the paise left over go one each to the
 * parts that lost the most in rounding ("largest remainder" method).
 *   splitAmount(1000, [1, 1, 1]) -> [334, 333, 333]
 *   splitAmount(1000, [4, 1])    -> [800, 200]
 */
export function splitAmount(total, weights) {
  const weightSum = weights.reduce((sum, w) => sum + w, 0);
  if (weights.length === 0 || weightSum <= 0) return weights.map(() => 0);

  const exact = weights.map((w) => (total * w) / weightSum);
  const parts = exact.map(Math.floor);
  let left = total - parts.reduce((sum, p) => sum + p, 0);

  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of byRemainder) {
    if (left === 0) break;
    parts[index] += 1;
    left -= 1;
  }
  return parts;
}

/**
 * One shared electricity line per room: the main bill split equally per
 * room, or by the number of people living in each room.
 * `people` is per room, in the same order as the result.
 */
export function sharedLines({ total, splitBy, people }) {
  const weights = splitBy === 'people' ? people : people.map(() => 1);
  const parts = splitAmount(total, weights);
  const totalPeople = people.reduce((sum, n) => sum + n, 0);

  return parts.map((amount, i) => ({
    type: 'electricity',
    label:
      splitBy === 'people'
        ? `Electricity: ${people[i]} of ${totalPeople} people's share of ${formatRupees(total)}`
        : `Electricity: equal share (1 of ${people.length} rooms) of ${formatRupees(total)}`,
    amount,
  }));
}

/** Sum of the line amounts. */
export function billTotal(lines) {
  return lines.reduce((sum, line) => sum + line.amount, 0);
}

/**
 * Rent is paid in arrears, so a month's bill is due in the NEXT month:
 * ("2026-12", 5) -> "2027-01-05". Never before the stay starts (a safety net).
 */
export function dueDateISO(month, dueDay, startISO) {
  const due = `${addMonths(month, 1)}-${String(dueDay).padStart(2, '0')}`;
  return startISO && startISO > due ? startISO : due;
}

/**
 * Months whose bill should already exist (its due date has passed) but has
 * not been made, oldest first. Rent is paid in arrears, so on 19 December the
 * November bill (due 5 December) is late, the December one is not yet.
 *
 * Only months after the last bill count: months before it can no longer be
 * billed (the billing sheet calls them "already billed for a later month").
 *
 * @param {object} p
 * @param {string} p.startISO         tenancy start date
 * @param {number} p.dueDay           1–28
 * @param {string|null} p.lastBilledMonth  latest month with a bill, or null
 * @param {string} p.today            "YYYY-MM-DD" in India
 * @returns {{ month: string, dueDate: string }[]}
 */
export function missingBillMonths({ startISO, dueDay, lastBilledMonth, today }) {
  const missing = [];
  let month = lastBilledMonth ? addMonths(lastBilledMonth, 1) : firstBillableMonth({ startISO });
  for (;;) {
    const dueDate = dueDateISO(month, dueDay, startISO);
    if (dueDate >= today) return missing; // due today or later: not late yet
    missing.push({ month, dueDate });
    month = addMonths(month, 1);
  }
}
