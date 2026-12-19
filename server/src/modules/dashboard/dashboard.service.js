import { addMonths, currentMonth, todayISO } from '../../shared/utils/date.js';
import { sumBillsDueByMonth } from '../billing/index.js';
import { countHousesAndRooms } from '../houses/index.js';
import { listRecentPayments, listRentStatus, paidOfBillsDueIn, sumPaymentsByMonth } from '../payments/index.js';
import { listOpenTenancies } from '../tenancies/index.js';

const HISTORY_MONTHS = 6;

/**
 * GET /dashboard: the figures on the home screen. Nothing is stored for the
 * dashboard; everything is read from the other modules each time.
 *
 * "This month" is the month rent is collected in: in December the families
 * pay their November bills, which are due in December. So "due this month"
 * counts bills by their due date, and "collected" counts payments by the day
 * they were paid.
 */
export async function getDashboard(today = todayISO()) {
  const month = currentMonth(new Date(`${today}T12:00:00Z`));
  const firstMonth = addMonths(month, -(HISTORY_MONTHS - 1));

  const [counts, tenancies, status, due, collected, recentPayments, billsPaid] = await Promise.all([
    countHousesAndRooms(),
    listOpenTenancies(),
    listRentStatus(today),
    sumBillsDueByMonth(firstMonth, month),
    sumPaymentsByMonth(firstMonth, month),
    listRecentPayments(5),
    paidOfBillsDueIn(month),
  ]);

  const owing = status.filter((row) => row.balance > 0);
  // Late = old dues still unpaid + unpaid bills past their due date.
  const lateAmount = (row) =>
    (row.oldDues?.due ?? 0) + row.unpaid.filter((bill) => bill.daysLate > 0).reduce((s, bill) => s + bill.due, 0);
  const lateRows = status.filter((row) => lateAmount(row) > 0);

  const inMonth = (rows, m) => rows.find((row) => row.month === m) ?? { total: 0, count: 0 };
  const history = Array.from({ length: HISTORY_MONTHS }, (_, i) => {
    const m = addMonths(firstMonth, i);
    return { month: m, due: inMonth(due, m).total, collected: inMonth(collected, m).total };
  });

  return {
    today,
    month,
    houses: counts.houses,
    rooms: counts.rooms,
    families: {
      living: tenancies.length,
      onNotice: tenancies.filter((t) => t.status === 'notice').length,
    },
    thisMonth: {
      due: inMonth(due, month).total,
      bills: inMonth(due, month).count,
      collected: inMonth(collected, month).total,
      payments: inMonth(collected, month).count,
      // Of the bills due this month: paid, taken from a deposit at move-out, still unpaid.
      billsPaid,
    },
    owed: {
      total: owing.reduce((s, row) => s + row.balance, 0),
      families: owing.length,
      late: lateRows.reduce((s, row) => s + lateAmount(row), 0),
      lateFamilies: lateRows.length,
    },
    deposits: tenancies.reduce((s, t) => s + (t.deposit?.amount ?? 0), 0),
    history,
    recentPayments,
  };
}
