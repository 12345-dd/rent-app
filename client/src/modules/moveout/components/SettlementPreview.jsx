import { FileText } from 'lucide-react';
import { formatDay } from '../../../shared/utils/date';
import { formatRupees } from '../../../shared/utils/money';

/**
 * The settlement, worked out by the server:
 *   deposit − what they owe − final bills − deductions = refund
 */
export function SettlementPreview({ preview }) {
  const { deposit, balanceBefore, bills, finalCharges, deductions, refund, stillOwes } = preview;

  return (
    <div className="space-y-4">
      <div>
        <h3 className="mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">Final bills (made on confirm)</h3>
        <ul className="space-y-2">
          {bills.map((bill) => (
            <li key={bill.month} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
              <p className="flex items-center justify-between gap-2 font-bold text-slate-900">
                <span className="flex items-center gap-1.5">
                  <FileText size={15} className="text-slate-400" aria-hidden="true" />
                  {bill.period}
                </span>
                <span>{formatRupees(bill.total)}</span>
              </p>
              <ul className="mt-1 space-y-0.5 text-sm text-slate-600">
                {bill.lines.map((line) => (
                  <li key={line.label} className="flex justify-between gap-3">
                    <span>{line.label}</span>
                    <span className="shrink-0">{formatRupees(line.amount)}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>

      <dl className="divide-y divide-slate-100 rounded-xl bg-white text-sm ring-1 ring-slate-200">
        <Line label="Deposit held" value={formatRupees(deposit)} />
        <Line
          label={balanceBefore > 0 ? 'Still unpaid before move-out' : balanceBefore < 0 ? 'Paid ahead (comes back to them)' : 'Unpaid before move-out'}
          value={balanceBefore === 0 ? formatRupees(0) : `${balanceBefore > 0 ? '−' : '+'} ${formatRupees(Math.abs(balanceBefore))}`}
        />
        <Line label="Final bills" value={`− ${formatRupees(finalCharges)}`} />
        {deductions.map((d, i) => (
          <Line key={i} label={`Deduction: ${d.reason}`} value={`− ${formatRupees(d.amount)}`} />
        ))}
        <div
          className={`flex items-center justify-between gap-3 rounded-b-xl px-4 py-3 ${refund < 0 ? 'bg-red-50' : 'bg-emerald-50'}`}
        >
          <dt className={`font-extrabold ${refund < 0 ? 'text-red-800' : 'text-emerald-900'}`}>
            {refund < 0 ? 'They still owe' : 'Refund to give back'}
          </dt>
          <dd className={`text-2xl font-black ${refund < 0 ? 'text-red-700' : 'text-emerald-700'}`}>
            {formatRupees(refund < 0 ? stillOwes : refund)}
          </dd>
        </div>
      </dl>
      <p className="text-xs text-slate-500">Move-out date: {formatDay(preview.moveOutDate)}</p>
    </div>
  );
}

function Line({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
      <dt className="text-slate-600">{label}</dt>
      <dd className="shrink-0 font-bold text-slate-900">{value}</dd>
    </div>
  );
}
