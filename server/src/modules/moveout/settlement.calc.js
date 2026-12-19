import { addMonths } from '../../shared/utils/date.js';
import { billingPeriod, partialRentLine, rentLine } from '../billing/index.js';

/**
 * Pure move-out maths: no database, no clock. Money in paise.
 */

/**
 * The rent still to be billed when a family leaves: every rent month from
 * their next unbilled month up to the day they left. Whole months at full
 * rent; the month they leave in, pro-rated by the days they stayed.
 *
 *   joined 6 Nov, last bill November, left 20 Jan ->
 *     December  6 Dec – 5 Jan   full rent
 *     January   6 Jan – 20 Jan  rent × 15/31
 *
 * Returns [] when the move-out day is inside a month that is already billed
 * (the caller turns that into an error).
 *
 * @returns {{ month: string, period: object, endsOn: string|null, line: object }[]}
 */
export function finalRentMonths({ startISO, rent, nextMonth, moveOutDate }) {
  const months = [];
  for (let month = nextMonth; ; month = addMonths(month, 1)) {
    const period = billingPeriod({ startISO, month });
    if (period.from > moveOutDate) return months;
    if (period.to <= moveOutDate) {
      months.push({ month, period, endsOn: null, line: rentLine({ rent, period }) });
    } else {
      months.push({ month, period, endsOn: moveOutDate, line: partialRentLine({ rent, period, lastDay: moveOutDate }) });
    }
  }
}

/**
 * The settlement, as in the spec:
 *   refund = deposit − balance − final charges − deductions
 * `balanceBefore` is what they owe before the final bills (negative = paid in
 * advance, which comes back to them). A negative refund means the deposit
 * does not cover everything: `stillOwes` is the shortfall.
 */
export function settle({ deposit, balanceBefore, finalCharges, deductions }) {
  const totalDeductions = deductions.reduce((sum, d) => sum + d.amount, 0);
  const refund = deposit - balanceBefore - finalCharges - totalDeductions;
  return {
    totalDeductions,
    owed: balanceBefore + finalCharges,
    refund,
    stillOwes: refund < 0 ? -refund : 0,
  };
}
