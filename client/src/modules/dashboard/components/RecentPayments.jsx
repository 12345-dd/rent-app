import { ArrowRight, Banknote, Smartphone } from 'lucide-react';
import { Link } from 'react-router';
import { formatDay } from '../../../shared/utils/date';
import { formatRupees } from '../../../shared/utils/money';

/** The last five payments received, newest first. */
export function RecentPayments({ payments }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-extrabold text-navy-900">Recent payments</h2>
        <Link to="/payments" className="inline-flex min-h-9 items-center gap-1 text-sm font-bold text-brand-700">
          All payments <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>

      {payments.length === 0 ? (
        <p className="mt-6 text-center text-sm text-slate-500">No payments recorded yet.</p>
      ) : (
        <ul className="mt-2 divide-y divide-slate-100">
          {payments.map((p) => {
            const Icon = p.mode === 'upi' ? Smartphone : Banknote;
            return (
              <li key={p._id}>
                <Link to={`/tenants/${p.tenancy}`} className="flex items-center gap-3 py-2.5 hover:bg-slate-50">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-slate-900">{p.tenant}</span>
                    <span className="block truncate text-xs text-slate-500">
                      {[p.room, p.house].filter(Boolean).join(' · ')} · {formatDay(p.paidOn, 'D MMM')} · {p.mode === 'upi' ? 'UPI' : 'Cash'}
                    </span>
                  </span>
                  <span className="font-bold text-slate-900">{formatRupees(p.amount)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
