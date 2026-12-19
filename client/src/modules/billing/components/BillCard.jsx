import { FileText, House, Plus, Zap } from 'lucide-react';
import { Link } from 'react-router';
import { formatDay } from '../../../shared/utils/date';
import { formatRupees } from '../../../shared/utils/money';

const LINE_ICON = { rent: House, electricity: Zap, other: Plus };

/**
 * One bill: room, family, each line with how it was worked out, and the total.
 * Used for the preview (not saved yet) and for bills already generated.
 */
export function BillCard({ billId, roomName, tenantName, lines, total, dueDate, note, draft = false }) {
  return (
    <article
      className={`flex flex-col rounded-2xl bg-white p-4 shadow-sm ring-1 ${draft ? 'ring-brand-200' : 'ring-slate-200/70'}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-extrabold text-navy-900">{roomName}</h3>
          <p className="truncate text-sm text-slate-500">{tenantName}</p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
            draft ? 'bg-brand-100 text-brand-800' : 'bg-emerald-100 text-emerald-800'
          }`}
        >
          {draft ? 'Preview' : 'Generated'}
        </span>
      </header>

      {note && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 ring-1 ring-amber-200">{note}</p>}

      <ul className="mt-3 flex-1 divide-y divide-slate-100 text-sm">
        {lines.map((line, i) => {
          const Icon = LINE_ICON[line.type] ?? Plus;
          return (
            <li key={i} className="flex items-start gap-2.5 py-2">
              <Icon size={15} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="min-w-0 flex-1 text-slate-600">{line.label}</span>
              <span className="shrink-0 font-semibold text-slate-900">{formatRupees(line.amount)}</span>
            </li>
          );
        })}
      </ul>

      <footer className="mt-2 flex items-end justify-between gap-3 border-t border-dashed border-slate-200 pt-3">
        <div className="space-y-1">
          <p className="text-xs text-slate-500">Due {formatDay(dueDate)}</p>
          {billId && (
            <Link
              to={`/bills/${billId}`}
              className="inline-flex min-h-8 items-center gap-1 text-sm font-bold text-brand-700 hover:text-brand-800"
            >
              <FileText size={15} aria-hidden="true" />
              View or send bill
            </Link>
          )}
        </div>
        <p className="text-right">
          <span className="block text-[11px] font-semibold tracking-wide text-slate-400 uppercase">Total</span>
          <span className="text-2xl font-black text-navy-900">{formatRupees(total)}</span>
        </p>
      </footer>
    </article>
  );
}
