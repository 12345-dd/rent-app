/**
 * Pure ledger maths: no database, no clock. Everything comes in as arguments,
 * so it is easy to unit test (Step 8). All money is in paise.
 *
 * What a family owes is never stored. It is always worked out from:
 *   balance = openingBalance + sum(bills.total) − sum(payments.amount)
 * Positive = they owe, negative = they have paid ahead.
 */

const sum = (items, key) => items.reduce((total, item) => total + item[key], 0);

/** The ledger formula. */
export function ledgerBalance({ openingBalance, bills, payments }) {
  return openingBalance + sum(bills, 'total') - sum(payments, 'amount');
}

/**
 * Which dues the money paid so far has covered. Payments are not tied to a
 * bill: money first pays the old dues, then the oldest bill, then the next…
 * (and old dues paid ahead count as money paid). Whatever is left over is
 * an advance toward the next bill.
 *
 * @param {object} p
 * @param {number} p.openingBalance  + owes, − paid ahead
 * @param {{ total: number, month: string }[]} p.bills
 * @param {{ amount: number }[]} p.payments
 * @returns {{
 *   opening: { owed: number, paid: number, due: number },
 *   bills: Array<object & { paid: number, due: number }>,  // oldest month first
 *   advance: number,
 * }}
 */
export function allocatePayments({ openingBalance, bills, payments }) {
  let credit = sum(payments, 'amount') + Math.max(0, -openingBalance);

  const owed = Math.max(0, openingBalance);
  const openingPaid = Math.min(credit, owed);
  credit -= openingPaid;

  const allocated = [...bills]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((bill) => {
      const paid = Math.min(credit, bill.total);
      credit -= paid;
      return { ...bill, paid, due: bill.total - paid };
    });

  return { opening: { owed, paid: openingPaid, due: owed - openingPaid }, bills: allocated, advance: credit };
}

const DAY_MS = 24 * 60 * 60 * 1000;
const daysBetween = (fromISO, toISO) =>
  Math.round((new Date(`${toISO}T00:00:00Z`) - new Date(`${fromISO}T00:00:00Z`)) / DAY_MS);

/**
 * Bills not fully paid, oldest first, with how late each is on `today`
 * (0 = not late yet: due today or later).
 */
export function unpaidBills(allocatedBills, today) {
  return allocatedBills
    .filter((bill) => bill.due > 0)
    .map((bill) => ({ ...bill, daysLate: Math.max(0, daysBetween(bill.dueDate, today)) }));
}

/**
 * The family's statement: old dues, bills and payments by date, each with
 * the balance after it. On the same day a bill comes before a payment.
 *
 * @param {object} p
 * @param {string} p.startISO           the app start / move-in date (old dues are dated then)
 * @param {number} p.openingBalance
 * @param {{ _id, month, total, billDate: string, label: string }[]} p.bills
 * @param {{ _id, amount, paidOn: string, mode: string, note: string }[]} p.payments
 */
export function buildStatement({ startISO, openingBalance, bills, payments }) {
  const entries = [
    ...bills.map((bill) => ({ kind: 'bill', date: bill.billDate, order: 1, change: bill.total, ...bill })),
    ...payments.map((payment) => ({ kind: 'payment', date: payment.paidOn, order: 2, change: -payment.amount, ...payment })),
  ].sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order);

  let balance = openingBalance;
  const rows = [];
  if (openingBalance !== 0) {
    rows.push({ kind: 'opening', date: startISO, change: openingBalance, balance });
  }
  for (const { order, ...entry } of entries) {
    balance += entry.change;
    rows.push({ ...entry, balance });
  }
  return rows;
}

/**
 * Which payments paid each bill, by the same FIFO rule as allocatePayments:
 * money paid earlier pays the oldest dues first (old dues, then bills by
 * month). Money paid ahead before the app (a negative opening balance) is
 * used first and shows with `payment: null`.
 *
 * @returns {Map<string, { payment: string|null, amount: number }[]>}  by bill id
 */
export function paymentsPerBill({ openingBalance, bills, payments }) {
  const byPaidDay = (a, b) =>
    a.paidOn.localeCompare(b.paidOn) || String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? ''));
  const credits = [
    ...(openingBalance < 0 ? [{ payment: null, left: -openingBalance }] : []),
    ...[...payments].sort(byPaidDay).map((p) => ({ payment: String(p._id), left: p.amount })),
  ];
  const debts = [
    ...(openingBalance > 0 ? [{ id: null, left: openingBalance }] : []),
    ...[...bills].sort((a, b) => a.month.localeCompare(b.month)).map((b) => ({ id: String(b._id), left: b.total })),
  ];

  const result = new Map(bills.map((b) => [String(b._id), []]));
  let c = 0;
  for (const debt of debts) {
    while (debt.left > 0 && c < credits.length) {
      const credit = credits[c];
      const amount = Math.min(debt.left, credit.left);
      if (debt.id) result.get(debt.id).push({ payment: credit.payment, amount });
      debt.left -= amount;
      credit.left -= amount;
      if (credit.left === 0) c += 1;
    }
  }
  return result;
}
