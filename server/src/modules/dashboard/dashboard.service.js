import { addMonths, currentMonth, todayISO } from '../../shared/utils/date.js';
import { sumBillsDueByMonth } from '../billing/index.js';
import { countHousesAndRooms } from '../houses/index.js';
import { listPayments, listRecentPayments, listRentStatus, monthReport, sumPaymentsByMonth } from '../payments/index.js';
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

  const [counts, tenancies, status, due, collected, recentPayments] = await Promise.all([
    countHousesAndRooms(),
    listOpenTenancies(),
    listRentStatus(today),
    sumBillsDueByMonth(firstMonth, month),
    sumPaymentsByMonth(firstMonth, month),
    listRecentPayments(5),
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

/**
 * GET /dashboard/report?month=2026-12: the month-end report, printed or saved
 * as a PDF around the end of the month. "December" means rent collected in
 * December: the bills due in December (the November bills), like the
 * "Billed for December" tile, and the money received during December.
 */
export async function getMonthlyReport(month, today = todayISO()) {
  const [families, received] = await Promise.all([monthReport(month, today), listPayments({ month })]);
  const billedFamilies = families.filter((f) => f.status !== 'none');
  // "Families paid" counts families living here now; moved-out ones are settled from their deposit.
  const livingBilled = billedFamilies.filter((f) => !f.movedOut);
  const sum = (rows, key) => rows.reduce((s, row) => s + row[key], 0);

  return {
    month,
    today,
    totals: {
      families: families.filter((f) => !f.movedOut).length,
      bills: billedFamilies.length,
      // Of the families living here with a bill due this month, how many paid it in full.
      livingBilled: livingBilled.length,
      paidFamilies: livingBilled.filter((f) => f.status === 'paid').length,
      movedOut: billedFamilies.length - livingBilled.length,
      billed: sum(billedFamilies, 'billed'),
      paid: sum(billedFamilies, 'paid'),
      fromDeposit: billedFamilies.filter((f) => f.status === 'settled').reduce((s, f) => s + f.billed - f.paid, 0),
      unpaid: sum(families, 'unpaid'),
      // Everything they owe today (older months too), and money paid ahead.
      owed: families.reduce((s, f) => s + Math.max(0, f.balance), 0),
      advance: families.reduce((s, f) => s + Math.max(0, -f.balance), 0),
      received: received.total,
      receivedByMode: received.byMode,
      deposits: sum(families, 'deposit'),
    },
    families,
    payments: received.payments.map((p) => ({
      _id: p._id,
      paidOn: p.paidOn,
      amount: p.amount,
      mode: p.mode,
      note: p.note,
      receivedBy: p.receivedBy?.name ?? null,
      tenant: p.tenancy?.tenant?.name ?? null,
      room: p.tenancy?.room?.name ?? null,
      house: p.house?.name ?? null,
    })),
  };
}
