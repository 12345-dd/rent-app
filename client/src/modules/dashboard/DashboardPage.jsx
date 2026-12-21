import { ArrowRight, Building2, CalendarDays, ReceiptIndianRupee, ShieldCheck, Wallet } from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '../auth';
import { MissingBillsAlert } from '../billing';
import { RentStatusList } from '../payments';
import { ErrorBox } from '../../shared/ui/ErrorBox';
import { formatLongDate, greeting, monthName } from '../../shared/utils/date';
import { formatRupees } from '../../shared/utils/money';
import { CollectionChart } from './components/CollectionChart';
import { MonthEndReport } from './components/MonthEndReport';
import { RecentPayments } from './components/RecentPayments';
import { StatTiles } from './components/StatTiles';
import { useDashboard } from './queries';

/** One sentence that says how this month is going. */
function summary(data) {
  if (data.houses === 0) return 'Add your first house to get started.';
  if (data.families.living === 0) return 'No families living here yet. Move a family in from a house.';
  const month = monthName(data.month);
  if (data.owed.total === 0) return `Everyone is paid up for now. ${formatRupees(data.thisMonth.collected)} collected in ${month}.`;
  return `${formatRupees(data.thisMonth.collected)} collected in ${month}, ${formatRupees(data.owed.total)} still to come in.`;
}

const QUICK_LINKS = [
  { to: '/billing', label: 'Make bills', icon: ReceiptIndianRupee },
  { to: '/payments', label: 'Record payment', icon: Wallet },
];

/**
 * Home screen: key figures, bills that should have been made, each family's
 * rent status, the last six months and the latest payments.
 */
export function DashboardPage() {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0] ?? '';
  const { data, isPending, error } = useDashboard();
  const isEmpty = data && data.houses === 0;
  const links = isEmpty ? [{ to: '/houses', label: 'Add a house', icon: Building2 }] : QUICK_LINKS;

  return (
    <section className="space-y-5 sm:space-y-6">
      <div className="relative isolate overflow-hidden rounded-2xl bg-linear-to-br from-navy-800 via-navy-900 to-navy-950 p-5 text-white shadow-xl shadow-navy-900/25 sm:p-8">
        <div aria-hidden="true" className="absolute -top-24 -left-16 -z-10 size-72 rounded-full bg-white/[0.05]" />
        <div aria-hidden="true" className="absolute -right-10 -bottom-28 -z-10 size-80 rounded-full bg-brand-500/25 blur-2xl" />

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-medium ring-1 ring-white/20 backdrop-blur md:hidden">
              <CalendarDays size={16} aria-hidden="true" />
              {formatLongDate()}
            </p>
            <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl md:mt-0">
              {greeting()},{' '}
              <span className="bg-linear-to-r from-amber-300 to-amber-400 bg-clip-text text-transparent">{firstName}</span>
            </h1>
            <p className="mt-2 max-w-lg text-white/85">{data ? summary(data) : ' '}</p>
            {data?.deposits > 0 && (
              <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-white/75">
                <ShieldCheck size={15} className="text-amber-300" aria-hidden="true" />
                {formatRupees(data.deposits)} held as deposits
              </p>
            )}
          </div>

          {data && (
            <div className="flex w-full gap-2 sm:w-auto">
              {links.map(({ to, label, icon: Icon }, i) => (
                <Link
                  key={to}
                  to={to}
                  className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold whitespace-nowrap transition sm:px-4 sm:flex-none ${
                    i === 0
                      ? 'bg-amber-400 text-navy-950 hover:bg-amber-300'
                      : 'bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/20'
                  }`}
                >
                  <Icon size={16} aria-hidden="true" />
                  {label}
                  {isEmpty && <ArrowRight size={16} aria-hidden="true" />}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <ErrorBox error={error} />

      {isPending && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-navy-900/10" />
          ))}
        </div>
      )}

      {data && !isEmpty && (
        <>
          <StatTiles data={data} />
          <MonthEndReport />
          <MissingBillsAlert showAllClear />
          <RentStatusList />
          <div className="grid gap-5 sm:gap-6 lg:grid-cols-5">
            <div className="min-w-0 lg:col-span-3">
              <CollectionChart history={data.history} currentMonth={data.month} />
            </div>
            <div className="min-w-0 lg:col-span-2">
              <RecentPayments payments={data.recentPayments} />
            </div>
          </div>
        </>
      )}
    </section>
  );
}
