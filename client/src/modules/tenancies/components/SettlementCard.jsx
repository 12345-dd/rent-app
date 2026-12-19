import { HandCoins } from 'lucide-react';
import { formatDay } from '../../../shared/utils/date';
import { formatRupees } from '../../../shared/utils/money';
import { PAYMENT_MODE_LABEL } from '../constants';

/**
 * A moved-out family's deposit settlement, as it was saved on the day:
 *   deposit − what they owed (incl. the final bills) − deductions = refund
 */
export function SettlementCard({ tenancy }) {
  const s = tenancy.settlement;
  if (!s) return null;
  const owed = s.balanceBefore + s.finalCharges;

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:p-5">
      <h2 className="flex items-center gap-2 text-base font-extrabold text-navy-900">
        <span className="grid size-8 place-items-center rounded-lg bg-navy-900 text-amber-300">
          <HandCoins size={16} aria-hidden="true" />
        </span>
        Deposit settlement
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Moved out on {formatDay(s.moveOutDate)}
        {s.finalMeterReading !== null && ` · final meter reading ${s.finalMeterReading}`}
        {s.settledBy?.name && ` · settled by ${s.settledBy.name}`}
      </p>

      <dl className="mt-3 divide-y divide-slate-100 text-sm">
        <Line label="Deposit held" value={formatRupees(s.deposit)} />
        <Line
          label={owed >= 0 ? 'Owed at move-out (incl. final bills)' : 'Paid ahead at move-out'}
          value={owed === 0 ? formatRupees(0) : `${owed > 0 ? '−' : '+'} ${formatRupees(Math.abs(owed))}`}
          hint={`${s.balanceBefore > 0 ? `${formatRupees(s.balanceBefore)} unpaid` : s.balanceBefore < 0 ? `${formatRupees(-s.balanceBefore)} paid ahead` : 'Nothing unpaid'} + final bills ${formatRupees(s.finalCharges)}`}
        />
        {s.deductions.map((d, i) => (
          <Line key={i} label={`Deduction: ${d.reason}`} value={`− ${formatRupees(d.amount)}`} />
        ))}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
          <dt className="font-extrabold text-navy-900">Refunded</dt>
          <dd className="text-right">
            <span className="text-xl font-black text-emerald-700">{formatRupees(s.refundAmount)}</span>
            {s.refundAmount > 0 && (
              <span className="block text-xs text-slate-500">
                {PAYMENT_MODE_LABEL[s.refundMode]} on {formatDay(s.refundedOn)}
              </span>
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
}

function Line({ label, value, hint }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-0.5 py-2.5">
      <dt className="text-slate-600">
        {label}
        {hint && <span className="block text-xs text-slate-400">{hint}</span>}
      </dt>
      <dd className="font-bold text-slate-900">{value}</dd>
    </div>
  );
}
