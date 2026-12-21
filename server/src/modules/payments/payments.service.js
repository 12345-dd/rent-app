import { AppError } from '../../shared/errors/AppError.js';
import { addMonths, dateToISO, isoToDate, monthLabel, todayISO } from '../../shared/utils/date.js';
import { formatRupees } from '../../shared/utils/money.js';
import { listBillsOfTenancies, nextBill, tenanciesWithBillsDueIn } from '../billing/index.js';
import { allowedUserName, findOrCreatePerson } from '../auth/index.js';
import { getTenancy, listOpenTenancies } from '../tenancies/index.js';
import { allocatePayments, buildStatement, ledgerBalance, paymentsPerBill, unpaidBills } from './ledger.calc.js';
import { Payment } from './payment.model.js';

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/** Bill documents -> what the ledger maths needs (ISO dates, a label). */
function toBillRows(bills) {
  return bills.map((bill) => ({
    _id: bill._id,
    month: bill.month,
    number: bill.number ?? null,
    total: bill.total,
    dueDate: dateToISO(bill.dueDate),
    billDate: todayISO(bill.createdAt), // the day it was made, in India
    label: `${monthLabel(bill.month)} bill`,
  }));
}

function toPaymentRows(payments) {
  return payments.map((payment) => ({
    _id: payment._id,
    amount: payment.amount,
    paidOn: dateToISO(payment.paidOn),
    mode: payment.mode,
    note: payment.note,
    createdAt: payment.createdAt,
  }));
}

/**
 * Everything about one family's rent account, worked out from its bills and
 * payments: the balance (ledger formula), what is still unpaid and how late,
 * the last bill and the next one.
 */
function account({ tenancy, bills, payments, today }) {
  const billRows = toBillRows(bills);
  const paymentRows = toPaymentRows(payments);
  const openingBalance = tenancy.openingBalance ?? 0;
  const allocation = allocatePayments({ openingBalance, bills: billRows, payments: paymentRows });
  const last = allocation.bills.at(-1) ?? null;

  return {
    balance: ledgerBalance({ openingBalance, bills: billRows, payments: paymentRows }),
    oldDues: allocation.opening,
    advance: allocation.advance,
    unpaid: unpaidBills(allocation.bills, today).map(({ _id, month, number, total, paid, due, dueDate, daysLate }) => ({
      _id,
      month,
      number,
      total,
      paid,
      due,
      dueDate,
      daysLate,
    })),
    lastBill: last && { _id: last._id, month: last.month, total: last.total, due: last.due, dueDate: last.dueDate },
    next:
      tenancy.status === 'closed'
        ? null
        : nextBill({ startISO: dateToISO(tenancy.startDate), dueDay: tenancy.dueDay, lastBilledMonth: last?.month ?? null }),
    totals: {
      billed: billRows.reduce((s, b) => s + b.total, 0),
      paid: paymentRows.reduce((s, p) => s + p.amount, 0),
    },
    // Used by getLedger and the bill-delete check; not sent as is.
    allocation,
    billRows,
    paymentRows,
  };
}

/**
 * GET /payments/ledger/:tenancyId: one family's rent account and statement
 * (old dues, every bill and payment, with the balance after each).
 */
export async function getLedger(tenancyId, today = todayISO()) {
  const tenancy = await getTenancy(tenancyId);
  const [bills, payments] = await Promise.all([
    listBillsOfTenancies([tenancy._id]),
    Payment.find({ tenancy: tenancy._id }).populate({ path: 'receivedBy', select: 'name' }).lean(),
  ]);
  const { allocation, billRows, paymentRows, ...summary } = account({ tenancy, bills, payments, today });

  // Each bill in the statement also shows how much of it is paid.
  const paidByBill = new Map(allocation.bills.map((b) => [String(b._id), { paid: b.paid, due: b.due }]));
  const receivedBy = new Map(payments.map((p) => [String(p._id), p.receivedBy?.name ?? null]));
  const statement = buildStatement({
    startISO: dateToISO(tenancy.startDate),
    openingBalance: tenancy.openingBalance ?? 0,
    bills: billRows.map((b) => ({ ...b, ...paidByBill.get(String(b._id)) })),
    payments: paymentRows.map((p) => ({ ...p, receivedBy: receivedBy.get(String(p._id)) })),
  }).reverse(); // newest first

  // Which payments paid each bill (oldest money pays the oldest dues first),
  // shown on the bill: "19 Dec · Cash · received by Mayur · ₹1,000".
  const paymentById = new Map(paymentRows.map((p) => [String(p._id), p]));
  const perBill = paymentsPerBill({ openingBalance: tenancy.openingBalance ?? 0, bills: billRows, payments: paymentRows });
  const billPayments = Object.fromEntries(
    [...perBill].map(([billId, parts]) => [
      billId,
      parts.map(({ payment, amount }) => {
        const p = payment && paymentById.get(payment);
        return p
          ? { payment, amount, paidOn: p.paidOn, mode: p.mode, receivedBy: receivedBy.get(payment) }
          : { payment: null, amount, paidOn: null, mode: null, receivedBy: null }; // paid ahead before the app
      }),
    ]),
  );

  return { tenancy: tenancy._id, ...summary, statement, billPayments };
}

/**
 * GET /payments/status: every family living here now, with what they owe,
 * their unpaid bills (how late) and their next bill. Most overdue first.
 */
export async function listRentStatus(today = todayISO()) {
  const tenancies = await listOpenTenancies();
  const ids = tenancies.map((t) => t._id);
  const [bills, payments] = await Promise.all([
    listBillsOfTenancies(ids),
    Payment.find({ tenancy: { $in: ids } }).populate({ path: 'receivedBy', select: 'name' }).lean(),
  ]);

  const byTenancy = (items) => {
    const map = new Map();
    for (const item of items) {
      const key = String(item.tenancy);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    }
    return map;
  };
  const billsOf = byTenancy(bills);
  const paymentsOf = byTenancy(payments);

  const rows = tenancies.map((tenancy) => {
    const key = String(tenancy._id);
    const { allocation, billRows, paymentRows, totals, ...summary } = account({
      tenancy,
      bills: billsOf.get(key) ?? [],
      payments: paymentsOf.get(key) ?? [],
      today,
    });
    return {
      tenancy: tenancy._id,
      tenant: { _id: tenancy.tenant._id, name: tenancy.tenant.name },
      room: { _id: tenancy.room._id, name: tenancy.room.name, floor: tenancy.room.floor },
      house: { _id: tenancy.house._id, name: tenancy.house.name },
      ...summary,
      // For the family cards on the Payments page: everything they paid, newest first.
      totalPaid: totals.paid,
      payments: (paymentsOf.get(key) ?? [])
        .map((p) => ({
          _id: p._id,
          amount: p.amount,
          paidOn: dateToISO(p.paidOn),
          mode: p.mode,
          note: p.note,
          receivedBy: p.receivedBy?.name ?? null,
          createdAt: p.createdAt,
        }))
        .sort((a, b) => b.paidOn.localeCompare(a.paidOn) || String(b.createdAt).localeCompare(String(a.createdAt))),
    };
  });

  const mostLate = (row) => Math.max(0, ...row.unpaid.map((b) => b.daysLate));
  return rows.sort(
    (a, b) =>
      mostLate(b) - mostLate(a) ||
      b.balance - a.balance ||
      collator.compare(a.house.name, b.house.name) ||
      a.room.floor - b.room.floor ||
      collator.compare(a.room.name, b.room.name),
  );
}

/** POST /payments: records money a family paid. */
export async function recordPayment(input, user) {
  const tenancy = await getTenancy(input.tenancy);
  assertNotSettled(tenancy);
  const startISO = dateToISO(tenancy.startDate);
  if (input.paidOn < startISO) {
    throw AppError.badRequest(
      `The payment date can't be before ${tenancy.isExisting ? 'the app start date' : 'the move-in date'} (${startISO}). Money from before that belongs in their old dues.`,
    );
  }

  let receiver = null;
  if (input.receivedByName) {
    // Only the people who use the app (APP_USERS) can be picked as "received by".
    const name = allowedUserName(input.receivedByName);
    if (!name) throw AppError.badRequest('Choose who received the money from the list');
    receiver = await findOrCreatePerson(name);
  }
  const payment = await Payment.create({
    tenancy: tenancy._id,
    house: tenancy.house._id,
    amount: input.amount,
    paidOn: isoToDate(input.paidOn),
    mode: input.mode,
    note: input.note,
    receivedBy: receiver?._id ?? user.id,
  });
  return payment;
}

/**
 * Used by billing, inside its transaction: bills that were already paid
 * before the app get a payment for their whole amount (cash, received by the
 * person making the bills).
 */
export async function recordPaidBills(list, user, session) {
  await Payment.insertMany(
    list.map((item) => ({
      tenancy: item.tenancy,
      house: item.house,
      amount: item.amount,
      paidOn: isoToDate(item.paidOn),
      mode: 'cash',
      note: item.note,
      receivedBy: user.id,
    })),
    { session },
  );
}

/**
 * Month-end report: every family living here now, plus anyone who moved out
 * with a bill due in `month`. For each: the bills due in that month and how
 * much of them is paid (oldest dues are paid first, as in the rent account),
 * what they paid during the month, and what they owe in all today.
 * Status: paid, part (some paid), unpaid, settled (moved out: settled from
 * the deposit) or none (no bill due in that month).
 */
export async function monthReport(month, today = todayISO()) {
  const open = await listOpenTenancies();
  const openIds = new Set(open.map((t) => String(t._id)));
  const movedOut = (await tenanciesWithBillsDueIn(month)).filter((id) => !openIds.has(String(id)));
  const tenancies = [...open, ...(await Promise.all(movedOut.map((id) => getTenancy(id))))];
  const ids = tenancies.map((t) => t._id);
  const [bills, payments] = await Promise.all([
    listBillsOfTenancies(ids),
    Payment.find({ tenancy: { $in: ids } }).populate({ path: 'receivedBy', select: 'name' }).lean(),
  ]);
  const inMonth = (iso) => iso.startsWith(month);

  const rows = tenancies.map((tenancy) => {
    const key = String(tenancy._id);
    const own = (items) => items.filter((x) => String(x.tenancy) === key);
    const { allocation, balance } = account({ tenancy, bills: own(bills), payments: own(payments), today });
    const due = allocation.bills.filter((b) => inMonth(b.dueDate));
    const billed = due.reduce((s, b) => s + b.total, 0);
    const paidOfBills = due.reduce((s, b) => s + b.paid, 0);
    const left = billed - paidOfBills;
    const status =
      due.length === 0
        ? 'none'
        : tenancy.status === 'closed'
          ? 'settled'
          : left === 0
            ? 'paid'
            : paidOfBills > 0
              ? 'part'
              : 'unpaid';
    return {
      tenancy: tenancy._id,
      tenant: { name: tenancy.tenant.name },
      room: { name: tenancy.room.name, floor: tenancy.room.floor },
      house: { _id: tenancy.house._id, name: tenancy.house.name },
      movedOut: tenancy.status === 'closed',
      bills: due.map((b) => ({ month: b.month, number: b.number, total: b.total, paid: b.paid, due: b.due, dueDate: b.dueDate })),
      billed,
      paid: paidOfBills,
      // A family who moved out was settled from the deposit: nothing is left to collect.
      unpaid: tenancy.status === 'closed' ? 0 : left,
      late: tenancy.status !== 'closed' && due.some((b) => b.due > 0 && b.dueDate < today),
      paidInMonth: own(payments)
        .filter((p) => inMonth(dateToISO(p.paidOn)))
        .reduce((s, p) => s + p.amount, 0),
      balance: tenancy.status === 'closed' ? 0 : balance,
      deposit: tenancy.status === 'closed' ? 0 : (tenancy.deposit?.amount ?? 0),
      status,
    };
  });

  const order = { unpaid: 0, part: 1, paid: 2, none: 3, settled: 4 };
  rows.sort(
    (a, b) =>
      collator.compare(a.house.name, b.house.name) ||
      order[a.status] - order[b.status] ||
      a.room.floor - b.room.floor ||
      collator.compare(a.room.name, b.room.name),
  );
  return rows;
}

/** DELETE /payments/:id: removes a payment entered by mistake. */
export async function deletePayment(id) {
  const payment = await Payment.findById(id);
  if (!payment) throw AppError.notFound('Payment not found');
  assertNotSettled(await getTenancy(payment.tenancy));
  await payment.deleteOne();
  return { _id: payment._id, tenancy: payment.tenancy };
}

/**
 * Once a family has moved out, their account was settled against the
 * deposit. A payment added or removed later would make that settlement wrong.
 */
function assertNotSettled(tenancy) {
  if (tenancy.status === 'closed') {
    throw AppError.conflict('This family has moved out and their account is settled, so its payments can no longer change');
  }
}

/**
 * Used by move-out: what the family owes right now by the ledger formula
 * (negative = paid in advance), and their payments total.
 */
export async function getAccountBalance(tenancy) {
  const [bills, payments] = await Promise.all([
    listBillsOfTenancies([tenancy._id]),
    Payment.find({ tenancy: tenancy._id }).lean(),
  ]);
  return ledgerBalance({
    openingBalance: tenancy.openingBalance ?? 0,
    bills: toBillRows(bills),
    payments: toPaymentRows(payments),
  });
}

/**
 * GET /payments?month=2026-12: money received in that month (by payment
 * date), newest first, with the family and room, and the total.
 */
export async function listPayments({ month }) {
  const payments = await Payment.find({
    paidOn: { $gte: isoToDate(`${month}-01`), $lt: isoToDate(`${addMonths(month, 1)}-01`) },
  })
    .populate({
      path: 'tenancy',
      select: 'tenant room',
      populate: [
        { path: 'tenant', select: 'name' },
        { path: 'room', select: 'name floor' },
      ],
    })
    .populate({ path: 'house', select: 'name' })
    .populate({ path: 'receivedBy', select: 'name' })
    .sort({ paidOn: -1, createdAt: -1 });

  return {
    month,
    total: payments.reduce((s, p) => s + p.amount, 0),
    byMode: {
      cash: payments.filter((p) => p.mode === 'cash').reduce((s, p) => s + p.amount, 0),
      upi: payments.filter((p) => p.mode === 'upi').reduce((s, p) => s + p.amount, 0),
    },
    payments,
  };
}

/**
 * Registered with billing (see index.js): a bill that money was already paid
 * toward can't be deleted, or the family's payments would suddenly count
 * toward something else.
 */
export async function assertNothingPaidToward(bill) {
  const tenancy = await getTenancy(bill.tenancy);
  const [bills, payments] = await Promise.all([
    listBillsOfTenancies([tenancy._id]),
    Payment.find({ tenancy: tenancy._id }).lean(),
  ]);
  const { allocation } = account({ tenancy, bills, payments, today: todayISO() });
  const paid = allocation.bills.find((b) => String(b._id) === String(bill._id))?.paid ?? 0;
  if (paid > 0) {
    throw AppError.conflict(
      `${formatRupees(paid)} has already been paid toward this bill, so it can't be deleted. If a payment was entered by mistake, delete it first.`,
    );
  }
}

/** Dashboard: money received in each month from `fromMonth` to `toMonth` (by payment date). */
export async function sumPaymentsByMonth(fromMonth, toMonth) {
  const rows = await Payment.aggregate([
    { $match: { paidOn: { $gte: isoToDate(`${fromMonth}-01`), $lt: isoToDate(`${addMonths(toMonth, 1)}-01`) } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$paidOn' } }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);
  return rows.map((row) => ({ month: row._id, total: row.total, count: row.count }));
}

/** Dashboard: the latest payments, newest first. */
export async function listRecentPayments(limit = 5) {
  const payments = await Payment.find()
    .sort({ paidOn: -1, createdAt: -1 })
    .limit(limit)
    .populate({ path: 'tenancy', select: 'tenant room', populate: [{ path: 'tenant', select: 'name' }, { path: 'room', select: 'name' }] })
    .populate({ path: 'house', select: 'name' })
    .lean();
  return payments.map((p) => ({
    _id: p._id,
    tenancy: p.tenancy?._id,
    tenant: p.tenancy?.tenant?.name ?? '—',
    room: p.tenancy?.room?.name ?? '',
    house: p.house?.name ?? '',
    amount: p.amount,
    paidOn: dateToISO(p.paidOn),
    mode: p.mode,
  }));
}
