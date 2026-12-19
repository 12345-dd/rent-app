import { formatDay, formatMonth } from '../../../shared/utils/date';
import { formatRupees } from '../../../shared/utils/money';

/**
 * What the family has to pay, worked out from their rent account (the
 * payments ledger, FIFO): what is left of this bill, plus anything else
 * still unpaid (old dues and other months' bills).
 */
export function amountsToPay({ bill, ledger }) {
  if (!ledger) return { thisDue: bill.total, others: [], totalToPay: bill.total, received: [] };

  const thisRow = ledger.unpaid.find((row) => row._id === bill._id);
  const thisDue = thisRow?.due ?? 0;
  const others = [
    ...(ledger.oldDues?.due > 0 ? [{ label: 'Old dues', amount: ledger.oldDues.due }] : []),
    ...ledger.unpaid
      .filter((row) => row._id !== bill._id)
      .map((row) => ({ label: `${formatMonth(row.month)} bill`, amount: row.due })),
  ];
  const totalToPay = thisDue + others.reduce((sum, row) => sum + row.amount, 0);
  // The payments that paid this bill (oldest money first), from the rent account.
  const received = ledger.billPayments?.[bill._id] ?? [];
  return { thisDue, others, totalToPay, received };
}

/**
 * The bill as a WhatsApp message. *text* is bold in WhatsApp.
 * Example:
 *   Namaste Rathore ji,
 *   *Rent bill: November 2026*
 *   408 · Room 2 · 11 Nov – 10 Dec 2026
 *   • Rent for 11 Nov – 10 Dec: ₹5,000
 *   …
 *   *Total to pay: ₹6,200*
 */
export function billMessage({ bill, ledger }) {
  const { house, room, period, tenancy } = bill;
  const name = tenancy?.tenant?.name ?? '';
  const where = house?.type === 'flat' ? house?.name : `${house?.name} · ${room?.name}`;
  const { thisDue, others, totalToPay, received } = amountsToPay({ bill, ledger });
  const paidOfThis = bill.total - thisDue;
  const receivedLines = received.map((part) => `• ${receivedText(part)}`);

  const lines = [
    `Namaste ${name} ji,`,
    '',
    `*Rent bill: ${formatMonth(bill.month)}*`,
    `${where} · ${formatDay(period.from, 'D MMM')} – ${formatDay(period.to)}`,
    '',
    ...bill.lines.map((line) => `• ${line.label} = ${formatRupees(line.amount)}`),
    '',
    `*Bill total: ${formatRupees(bill.total)}*`,
  ];

  if (totalToPay <= 0) {
    lines.push('', '*Paid in full.*', ...receivedLines, '', 'Thank you!');
    return lines.join('\n');
  }

  if (paidOfThis > 0) lines.push(`Already paid: ${formatRupees(paidOfThis)}`, ...receivedLines);
  if (others.length) {
    lines.push('', 'Also unpaid:', ...others.map((row) => `• ${row.label}: ${formatRupees(row.amount)}`));
  }
  if (paidOfThis > 0 || others.length) lines.push('', `*Total to pay: ${formatRupees(totalToPay)}*`);

  lines.push(`Please pay by *${formatDay(bill.dueDate, 'D MMMM YYYY')}*.`, '', 'Thank you!');
  return lines.join('\n');
}

const MODE = { cash: 'cash', upi: 'UPI' };

/** "₹1,000 received on 19 Dec 2026 (cash) by Mayur" */
export function receivedText({ amount, paidOn, mode, receivedBy }) {
  if (!paidOn) return `${formatRupees(amount)} paid ahead before the app`;
  return [
    `${formatRupees(amount)} received on ${formatDay(paidOn)}`,
    mode ? ` (${MODE[mode] ?? mode})` : '',
    receivedBy ? ` by ${receivedBy}` : '',
  ].join('');
}

/**
 * A wa.me link opens WhatsApp (the app on a phone, WhatsApp Web on a computer)
 * with a chat to this number and the message typed in. Nothing is sent until
 * you press send there. Numbers are stored as 10 digits, so India's 91 goes in front.
 */
export function whatsappLink(phone, text) {
  const number = /^\d{10}$/.test(phone ?? '') ? `91${phone}` : '';
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
