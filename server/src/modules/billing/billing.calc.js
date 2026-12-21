import {
  addDaysISO,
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
 * Existing tenant: anything owed from before is in the opening balance, so the
 * past is never billed again.
 */
export function firstBillableMonth({ startISO }) {
  return monthOfISO(startISO);
}

/**
 * An existing family can be billed one month before their app start: the
 * start moves back a month on the same day, e.g. 18 Dec -> 18 Nov, so the
 * "November" rent month 18 Nov – 17 Dec can be billed.
 * ("2026-12-18") -> "2026-11-18";  ("2026-03-31") -> "2026-02-28".
 */
export function startOneMonthEarlier(startISO) {
  return dayOf(addMonths(monthOfISO(startISO), -1), Number(startISO.slice(8, 10)));
}

/** Day `day` of `month`, or its last day if shorter: ("2027-02", 31) -> "2027-02-28". */
function dayOf(month, day) {
  return `${month}-${String(Math.min(day, daysInMonth(month))).padStart(2, '0')}`;
}

/**
 * The rent month a bill covers. A family's month runs from the day they
 * moved in: someone who joined on 6 November has months 6 Nov – 5 Dec,
 * 6 Dec – 5 Jan, and so on. The bill for "November" is that first one.
 * Starting on the 1st gives plain calendar months.
 *
 * @returns {{ from: string, to: string, next: string }} `next` is the day
 *   after `to`: the day the month is complete and its bill can be made.
 */
export function billingPeriod({ startISO, month }) {
  const day = Number(startISO.slice(8, 10));
  const from = dayOf(month, day);
  const next = dayOf(addMonths(month, 1), day);
  return { from, to: addDaysISO(next, -1), next };
}

/** "2026-11-06" -> "6 Nov 2026" (or "6 Nov" without the year). */
export function shortDay(iso, withYear = true) {
  const text = `${Number(iso.slice(8, 10))} ${shortMonthLabel(iso.slice(0, 7))}`;
  return withYear ? `${text} ${iso.slice(0, 4)}` : text;
}

/** "6 Nov – 5 Dec 2026", or "November 2026" for a whole calendar month. */
export function periodLabel({ from, to }) {
  if (from.endsWith('-01') && to === dayOf(from.slice(0, 7), 31)) return monthLabel(from.slice(0, 7));
  return `${shortDay(from, false)} – ${shortDay(to)}`;
}

/**
 * The rent line: always the full monthly rent, because a bill always covers
 * one whole rent month (see billingPeriod). Nothing is pro-rated.
 */
export function rentLine({ rent, period }) {
  return { type: 'rent', label: `Rent for ${periodLabel(period)}`, amount: rent };
}

/**
 * Rent for part of a rent month, when a family leaves before it is over:
 * rent × days stayed ÷ days in that rent month, rounded to the paisa.
 * Left on 20 Jan, month 6 Jan – 5 Feb (31 days): 15 days -> rent × 15/31.
 * `lastDay` is the last day they stayed (counted).
 */
export function partialRentLine({ rent, period, lastDay }) {
  const days = daysBetween(period.from, lastDay) + 1;
  const monthDays = daysBetween(period.from, period.next);
  if (days >= monthDays) return rentLine({ rent, period });
  return {
    type: 'rent',
    label: `Rent for ${periodLabel({ from: period.from, to: lastDay })} (${days} of ${monthDays} days)`,
    amount: Math.round((rent * days) / monthDays),
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** Whole days from one "YYYY-MM-DD" to another. */
function daysBetween(fromISO, toISO) {
  return Math.round((Date.parse(`${toISO}T00:00:00Z`) - Date.parse(`${fromISO}T00:00:00Z`)) / DAY_MS);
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
 * The main meter's bill in a shared house: (reading now − last reading) × the
 * house's rate per unit, e.g. 8000 → 8300 = 300 units × ₹8 = ₹2,400.
 */
export function mainMeterBill({ previous, current, ratePerUnit }) {
  if (current < previous) {
    throw new RangeError(`Main meter reading ${current} is less than the last reading ${previous}`);
  }
  const units = current - previous;
  return {
    previous,
    current,
    units,
    ratePerUnit,
    total: units * ratePerUnit,
    label: `main meter ${previous} → ${current} = ${units} units × ${formatRupees(ratePerUnit)}`,
  };
}

/**
 * One shared electricity line per room: the main bill split equally per
 * room, or by the number of people living in each room.
 * `people` is per room, in the same order as the result. `source` (optional)
 * says where the total came from, e.g. "main meter 8000 → 8300 = 300 units × ₹8".
 */
export function sharedLines({ total, splitBy, people, source = null }) {
  const weights = splitBy === 'people' ? people : people.map(() => 1);
  const parts = splitAmount(total, weights);
  const totalPeople = people.reduce((sum, n) => sum + n, 0);

  return parts.map((amount, i) => ({
    type: 'electricity',
    label:
      (splitBy === 'people'
        ? `Electricity: ${people[i]} of ${totalPeople} people's share of ${formatRupees(total)}`
        : `Electricity: equal share (1 of ${people.length} rooms) of ${formatRupees(total)}`) +
      (source ? ` (${source})` : ''),
    amount,
  }));
}

/** Sum of the line amounts. */
export function billTotal(lines) {
  return lines.reduce((sum, line) => sum + line.amount, 0);
}

/**
 * Rent is paid after the rent month is complete, on the due day of the next
 * calendar month: ("2026-11", 6) -> "2026-12-06". Never before the rent month
 * is complete: joined 25 Nov, due day 5 -> due 25 Dec, not 5 Dec.
 */
export function dueDateISO(month, dueDay, startISO) {
  const due = `${addMonths(month, 1)}-${String(dueDay).padStart(2, '0')}`;
  const { next } = billingPeriod({ startISO, month });
  return next > due ? next : due;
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

/**
 * A family's next bill: the month after their last bill (or their first
 * month), the rent month it covers, when it can be made and when it is due.
 * e.g. joined 6 Nov, last bill November -> December: 6 Dec – 5 Jan, make it
 * from 6 Jan, due 6 Jan.
 */
export function nextBill({ startISO, dueDay, lastBilledMonth }) {
  const month = lastBilledMonth ? addMonths(lastBilledMonth, 1) : firstBillableMonth({ startISO });
  const { from, to, next } = billingPeriod({ startISO, month });
  return { month, from, to, canMakeFrom: next, dueDate: dueDateISO(month, dueDay, startISO) };
}
