import { Banknote, ChevronDown, Plus, Smartphone, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { formatDay } from '../../../shared/utils/date';
import { formatRupees } from '../../../shared/utils/money';
import { MODE_LABEL } from '../constants';

/** How many payments show before "Show all". */
const FIRST = 4;

/**
 * One family on the Payments page: what they owe now, how much they have
 * paid in all, and every payment they made (newest first): when, cash or
 * UPI, who received it, and the amount.
 */
export function FamilyPaymentsCard({ family, onRecord, onDelete }) {
  const [showAll, setShowAll] = useState(false);
  const { tenant, room, house, balance, totalPaid, payments } = family;
  const shown = showAll ? payments : payments.slice(0, FIRST);
  const initials = tenant.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <article className="flex min-w-0 flex-col rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
      <header className="flex items-start gap-3 p-4 pb-3">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-navy-900 text-sm font-black text-amber-400"
        >
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <Link
            to={`/tenants/${family.tenancy}`}
            className="block truncate text-base font-extrabold text-navy-900 capitalize hover:underline"
          >
            {tenant.name}
          </Link>
          <p className="truncate text-sm text-slate-500">
            {room.name} · {house.name}
          </p>
        </div>
        <BalanceBadge balance={balance} />
      </header>

      <dl className="mx-4 grid grid-cols-2 gap-2">
        <div className="min-w-0 rounded-xl bg-emerald-50 px-3 py-2 ring-1 ring-emerald-100">
          <dt className="text-[11px] font-bold tracking-wide text-emerald-700 uppercase">Paid in all</dt>
          <dd className="truncate text-lg font-black text-emerald-800">{formatRupees(totalPaid)}</dd>
        </div>
        <div className="min-w-0 rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200/70">
          <dt className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">Payments</dt>
          <dd className="truncate text-lg font-black text-navy-900">
            {payments.length}
            {payments[0] && (
              <span className="ml-1.5 text-xs font-semibold text-slate-500">last {formatDay(payments[0].paidOn, 'D MMM')}</span>
            )}
          </dd>
        </div>
      </dl>

      <div className="flex-1 px-4 pt-3">
        {payments.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 px-3 py-4 text-center text-sm text-slate-500">
            No payments yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {shown.map((payment) => (
              <PaymentRow key={payment._id} payment={payment} onDelete={() => onDelete(payment)} />
            ))}
          </ul>
        )}
        {payments.length > FIRST && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            aria-expanded={showAll}
            className="mt-1 inline-flex min-h-9 items-center gap-1 text-sm font-bold text-brand-700 hover:text-brand-800"
          >
            <ChevronDown size={16} className={`transition-transform ${showAll ? 'rotate-180' : ''}`} aria-hidden="true" />
            {showAll ? 'Show fewer' : `Show all ${payments.length} payments`}
          </button>
        )}
      </div>

      <footer className="mt-3 border-t border-slate-100 p-3">
        <button
          type="button"
          onClick={onRecord}
          className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg text-sm font-bold text-brand-700 hover:bg-brand-50"
        >
          <Plus size={16} aria-hidden="true" />
          Record payment
        </button>
      </footer>
    </article>
  );
}

function BalanceBadge({ balance }) {
  if (balance > 0) {
    return (
      <span className="shrink-0 rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold whitespace-nowrap text-red-700 ring-1 ring-red-200">
        Owes {formatRupees(balance)}
      </span>
    );
  }
  if (balance < 0) {
    return (
      <span className="shrink-0 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold whitespace-nowrap text-sky-700 ring-1 ring-sky-200">
        Paid ahead {formatRupees(-balance)}
      </span>
    );
  }
  return (
    <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold whitespace-nowrap text-emerald-700 ring-1 ring-emerald-200">
      All paid
    </span>
  );
}

function PaymentRow({ payment, onDelete }) {
  const ModeIcon = payment.mode === 'upi' ? Smartphone : Banknote;
  return (
    <li className="flex items-start gap-3 py-2.5 text-sm">
      <div className="w-10 shrink-0 text-center">
        <p className="text-base leading-none font-black text-navy-900">{formatDay(payment.paidOn, 'D')}</p>
        <p className="text-[11px] text-slate-500">{formatDay(payment.paidOn, 'MMM YY')}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-slate-700">
          <ModeIcon size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
          {MODE_LABEL[payment.mode]}
          {payment.receivedBy && (
            <span className="truncate text-slate-500">
              · received by <span className="font-semibold text-slate-700">{payment.receivedBy}</span>
            </span>
          )}
        </p>
        {payment.note && <p className="truncate text-xs text-slate-500 italic">{payment.note}</p>}
      </div>
      <p className="shrink-0 font-extrabold text-emerald-700">{formatRupees(payment.amount)}</p>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete payment of ${formatRupees(payment.amount)} on ${formatDay(payment.paidOn)}`}
        className="-mt-1 grid size-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
      >
        <Trash2 size={15} aria-hidden="true" />
      </button>
    </li>
  );
}
