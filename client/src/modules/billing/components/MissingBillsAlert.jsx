import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { formatDay, formatMonth } from '../../../shared/utils/date';
import { useMissingBills } from '../queries';

/** Rows -> one group per house and month, since one "Make bills" click covers them all. */
function groupByHouseAndMonth(rows) {
  const groups = new Map();
  // Rows come oldest first. Bills go month by month, so a family's November
  // bill waits for its October one: remember the first missing month per family.
  const firstMissing = new Map();
  for (const row of rows) {
    if (!firstMissing.has(row.tenancy)) firstMissing.set(row.tenancy, row.month);
    const key = `${row.house._id}|${row.month}`;
    if (!groups.has(key)) groups.set(key, { key, house: row.house, month: row.month, rows: [] });
    groups.get(key).rows.push({ ...row, waitsFor: firstMissing.get(row.tenancy) < row.month ? firstMissing.get(row.tenancy) : null });
  }
  return [...groups.values()].map((group) => ({
    ...group,
    // Every family here must first be billed for an earlier month: no button yet.
    waitsFor: group.rows.every((row) => row.waitsFor) ? group.rows[0].waitsFor : null,
  }));
}

const monthName = (month) => formatMonth(month).split(' ')[0];

const lateText = (days) => (days === 1 ? '1 day late' : `${days} days late`);

/**
 * "Bills not made yet": families whose due date has passed but whose bill for
 * that month was never generated. Rent is paid in arrears, so on 19 December
 * this lists November bills that were due on (say) 5 December.
 *
 * Shown on the Dashboard and the Billing page. `current` ({ house, month }) is
 * the house and month already open on the Billing page; that group gets no button.
 * `showAllClear` shows a small green line when nothing is missing.
 */
export function MissingBillsAlert({ current, showAllClear = false }) {
  const { data: rows, isPending, error } = useMissingBills();

  if (error) return <ErrorBox error={error} />;
  if (isPending) return null;

  if (rows.length === 0) {
    if (!showAllClear) return null;
    return (
      <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200">
        <CheckCircle2 size={18} className="shrink-0" aria-hidden="true" />
        All bills are made. No family is waiting for a bill past its due date.
      </p>
    );
  }

  const groups = groupByHouseAndMonth(rows);

  return (
    <section
      aria-labelledby="missing-bills-title"
      className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200 sm:p-5"
    >
      <h2 id="missing-bills-title" className="flex items-center gap-2 font-extrabold text-amber-900">
        <AlertTriangle size={20} className="shrink-0 text-amber-600" aria-hidden="true" />
        {rows.length === 1 ? '1 bill not made yet' : `${rows.length} bills not made yet`}
      </h2>
      <p className="mt-0.5 text-sm text-amber-800">The due date has passed, but the bill was never generated.</p>

      <ul className="mt-3 space-y-3">
        {groups.map((group) => {
          const isCurrent = current?.house === group.house._id && current?.month === group.month;
          return (
            <li key={group.key} className="rounded-xl bg-white p-3 ring-1 ring-amber-200/70 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-navy-900">
                  {group.house.name} · <span className="text-amber-800">{formatMonth(group.month)}</span>
                </p>
                {isCurrent ? (
                  <span className="text-xs font-semibold text-slate-500">Open below</span>
                ) : group.waitsFor ? (
                  <span className="text-xs font-semibold text-slate-500">Make {monthName(group.waitsFor)} first</span>
                ) : (
                  <Link
                    to={`/billing?month=${group.month}&house=${group.house._id}`}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-navy-900 px-3 text-sm font-bold text-white hover:bg-navy-950"
                  >
                    Make {monthName(group.month)} bills
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                )}
              </div>
              <ul className="mt-2 divide-y divide-slate-100 text-sm">
                {group.rows.map((row) => (
                  <li key={row.tenancy} className="flex flex-wrap items-baseline justify-between gap-x-3 py-1.5">
                    <span className="min-w-0 text-slate-700">
                      <span className="font-semibold">{row.room.name}</span> · {row.tenant.name}
                    </span>
                    <span className="text-xs text-slate-500">
                      Due {formatDay(row.dueDate)} ·{' '}
                      <span className="font-bold text-red-700">{lateText(row.daysLate)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
