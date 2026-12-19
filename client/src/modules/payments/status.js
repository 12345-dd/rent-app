import { formatDay, formatMonth } from '../../shared/utils/date';
import { formatRupees } from '../../shared/utils/money';

const monthOnly = (month) => formatMonth(month).split(' ')[0];

/**
 * A family's account in words, for the rent account card and the dashboard:
 *   { tone: 'late' | 'due' | 'paid' | 'none', headline, details: [] }
 * `account` is a rent status row or a ledger (same summary fields).
 */
export function describeAccount(account) {
  const { balance, unpaid, oldDues, lastBill, advance } = account;
  const details = [];

  if (oldDues?.due > 0) details.push(`Old dues: ${formatRupees(oldDues.due)}`);
  for (const bill of unpaid) {
    const part = bill.paid > 0 ? ` (${formatRupees(bill.paid)} of ${formatRupees(bill.total)} paid)` : '';
    details.push(
      bill.daysLate > 0
        ? `${monthOnly(bill.month)} bill: ${formatRupees(bill.due)} due${part} · ${bill.daysLate} ${bill.daysLate === 1 ? 'day' : 'days'} late`
        : `${monthOnly(bill.month)} bill: ${formatRupees(bill.due)} due on ${formatDay(bill.dueDate)}${part}`,
    );
  }
  if (advance > 0) details.push(`${formatRupees(advance)} paid ahead for the next bill`);

  const late = unpaid.some((bill) => bill.daysLate > 0);
  if (balance > 0) {
    return { tone: late ? 'late' : 'due', headline: `Owes ${formatRupees(balance)}`, details };
  }
  if (lastBill) {
    return { tone: 'paid', headline: `${monthOnly(lastBill.month)} bill paid`, details };
  }
  return { tone: balance < 0 ? 'paid' : 'none', headline: balance < 0 ? 'Paid ahead' : 'No bills yet', details };
}

/** "Next: December bill (6 Dec – 5 Jan), made on 6 Jan, due 6 Jan". */
export function describeNextBill(next) {
  if (!next) return null;
  return `Next: ${monthOnly(next.month)} bill (${formatDay(next.from, 'D MMM')} – ${formatDay(next.to, 'D MMM')}), made from ${formatDay(next.canMakeFrom, 'D MMM')}, due ${formatDay(next.dueDate, 'D MMM')}`;
}

export const TONE_CLASSES = {
  late: 'bg-red-50 text-red-800 ring-red-200',
  due: 'bg-amber-50 text-amber-900 ring-amber-200',
  paid: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  none: 'bg-slate-50 text-slate-700 ring-slate-200',
};
