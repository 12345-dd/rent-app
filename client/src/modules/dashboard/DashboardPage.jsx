import { ArrowRight, Building2, CalendarDays, ReceiptIndianRupee, Sparkles, UsersRound, Wallet } from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '../auth';
import { MissingBillsAlert } from '../billing';
import { RentStatusList } from '../payments';
import { formatLongDate, greeting } from '../../shared/utils/date';

const SECTIONS = [
  {
    icon: Building2,
    title: 'Houses & rooms',
    text: 'Add houses and see which rooms are occupied.',
    to: '/houses',
    tone: 'from-sky-400 to-brand-600 shadow-brand-600/30',
  },
  {
    icon: UsersRound,
    title: 'Tenants',
    text: 'Move a family in and keep their details.',
    to: '/tenants',
    tone: 'from-emerald-400 to-teal-600 shadow-teal-600/30',
  },
  {
    icon: ReceiptIndianRupee,
    title: 'Monthly bills',
    text: 'Rent and electricity, generated in one go.',
    to: '/billing',
    tone: 'from-amber-400 to-orange-500 shadow-orange-500/30',
  },
  {
    icon: Wallet,
    title: 'Payments',
    text: 'Record cash or UPI and track dues.',
    to: '/payments',
    tone: 'from-violet-500 to-fuchsia-500 shadow-violet-600/30',
  },
];

/**
 * Placeholder until Step 6 builds the real dashboard (totals, overdue list, room counts).
 */
export function DashboardPage() {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0] ?? '';

  return (
    <section className="space-y-5 sm:space-y-6">
      <div className="relative isolate overflow-hidden rounded-2xl bg-linear-to-br from-navy-800 via-navy-900 to-navy-950 p-5 text-white shadow-xl shadow-navy-900/25 sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="absolute -top-24 -left-16 -z-10 size-72 rounded-full bg-white/[0.05]"
        />
        <div
          aria-hidden="true"
          className="absolute -right-10 -bottom-28 -z-10 size-80 rounded-full bg-brand-500/25 blur-2xl"
        />
        <div aria-hidden="true" className="absolute top-6 right-8 -z-10 size-24 rounded-full bg-white/[0.06]" />

        <p className="inline-flex items-center gap-2 rounded-full bg-white/15 md:hidden px-3 py-1 text-sm font-medium ring-1 ring-white/20 backdrop-blur">
          <CalendarDays size={16} aria-hidden="true" />
          {formatLongDate()}
        </p>
        <h1 className="mt-3 font-display md:mt-0 text-3xl font-extrabold sm:text-4xl">
          {greeting()},{' '}
          <span className="bg-linear-to-r from-amber-300 to-amber-400 bg-clip-text text-transparent">
            {firstName}
          </span>
        </h1>
        <p className="mt-2 max-w-md text-white/85">
          Your houses, rooms and rent will appear here once they are added.
        </p>
      </div>

      <MissingBillsAlert showAllClear />

      <RentStatusList />

      <div>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold tracking-wide text-slate-500 uppercase">
          <Sparkles size={16} className="text-amber-500" aria-hidden="true" />
          Get started
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
          {SECTIONS.map(({ icon: Icon, title, text, tone, to }) => {
            const content = (
              <>
                <span
                  className={`grid size-12 shrink-0 place-items-center rounded-2xl bg-linear-to-br text-white shadow-lg ${tone}`}
                >
                  <Icon size={24} aria-hidden="true" />
                </span>
                <div className="flex-1">
                  <p className="font-bold">{title}</p>
                  <p className="text-sm text-slate-500">{text}</p>
                </div>
                {to ? (
                  <span className="flex items-center gap-1 text-sm font-bold text-brand-700">
                    Open <ArrowRight size={16} aria-hidden="true" />
                  </span>
                ) : (
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-slate-500 uppercase">
                    Soon
                  </span>
                )}
              </>
            );
            const cardClass =
              'flex items-center gap-4 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200/70 sm:flex-col sm:items-start sm:p-5';
            return to ? (
              <Link
                key={title}
                to={to}
                className={`${cardClass} transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5 hover:ring-brand-200`}
              >
                {content}
              </Link>
            ) : (
              <div key={title} className={cardClass}>
                {content}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
