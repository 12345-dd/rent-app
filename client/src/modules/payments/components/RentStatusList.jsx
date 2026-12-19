import { ChevronRight, Wallet } from 'lucide-react';
import { Link } from 'react-router';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { formatRupees } from '../../../shared/utils/money';
import { useRentStatus } from '../queries';
import { describeAccount, describeNextBill, TONE_CLASSES } from '../status';

const TONE_DOT = {
  late: 'bg-red-500',
  due: 'bg-amber-500',
  paid: 'bg-emerald-500',
  none: 'bg-slate-300',
};

/**
 * Dashboard: one line per family living here now. Whether their last bill is
 * paid or how much they owe (and how late), and when their next bill is due.
 * Most overdue first.
 */
export function RentStatusList() {
  const { data: rows, isPending, error } = useRentStatus();

  if (error) return <ErrorBox error={error} />;
  if (isPending) return <div className="h-40 animate-pulse rounded-2xl bg-navy-900/10" />;
  if (rows.length === 0) return null;

  const owing = rows.filter((row) => row.balance > 0);
  const totalOwed = owing.reduce((sum, row) => sum + row.balance, 0);
  const lateCount = rows.filter((row) => row.unpaid.some((bill) => bill.daysLate > 0)).length;

  return (
    <section aria-labelledby="rent-status-title" className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="rent-status-title" className="flex items-center gap-2 text-base font-extrabold text-navy-900">
          <span className="grid size-8 place-items-center rounded-lg bg-navy-900 text-amber-300">
            <Wallet size={16} aria-hidden="true" />
          </span>
          Rent status
        </h2>
        <p className="text-sm text-slate-600">
          {owing.length === 0 ? (
            <span className="font-bold text-emerald-700">Everyone is paid up</span>
          ) : (
            <>
              <span className="font-bold text-navy-900">{formatRupees(totalOwed)}</span> owed by {owing.length}{' '}
              {owing.length === 1 ? 'family' : 'families'}
              {lateCount > 0 && <span className="font-bold text-red-700"> · {lateCount} late</span>}
            </>
          )}
        </p>
      </div>

      <ul className="mt-3 space-y-2">
        {rows.map((row) => {
          const status = describeAccount(row);
          const next = describeNextBill(row.next);
          return (
            <li key={row.tenancy}>
              <Link
                to={`/tenants/${row.tenancy}`}
                className="flex items-start gap-3 rounded-xl p-3 ring-1 ring-slate-200/70 transition hover:bg-slate-50 hover:ring-brand-200"
              >
                <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${TONE_DOT[status.tone]}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <p className="font-bold text-navy-900">
                      {row.tenant.name}{' '}
                      <span className="font-medium text-slate-500">
                        · {row.room.name}, {row.house.name}
                      </span>
                    </p>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${TONE_CLASSES[status.tone]}`}>
                      {status.headline}
                    </span>
                  </div>
                  {status.details.length > 0 && (
                    <p className="mt-0.5 text-sm text-slate-600">{status.details.join(' · ')}</p>
                  )}
                  {next && <p className="mt-0.5 text-xs text-slate-500">{next}</p>}
                </div>
                <ChevronRight size={18} className="mt-1 shrink-0 text-slate-300" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
