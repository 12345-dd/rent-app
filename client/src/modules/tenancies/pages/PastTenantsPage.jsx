import { ChevronRight, History, Phone, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { formatDay } from '../../../shared/utils/date';
import { initials } from '../../../shared/utils/initials';
import { formatRupees } from '../../../shared/utils/money';
import { formatPhone } from '../../../shared/utils/phone';
import { usePastTenancies } from '../queries';

/** Families who have moved out, newest first, with a search box. Each opens their full account. */
export function PastTenantsPage() {
  const { data = [], isPending, error, refetch } = usePastTenancies();
  const [query, setQuery] = useState('');

  const tenancies = [...data].sort((a, b) => (b.lastDate ?? '').localeCompare(a.lastDate ?? ''));
  const needle = query.trim().toLowerCase();
  const shown = needle
    ? tenancies.filter((t) =>
        [t.tenant?.name, t.tenant?.phone, t.room?.name, t.house?.name].some((v) => v?.toLowerCase().includes(needle)),
      )
    : tenancies;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-black text-navy-900">Past tenants</h1>
          <p className="mt-1 text-slate-500">
            {isPending ? 'Loading…' : `${tenancies.length} ${tenancies.length === 1 ? 'family has' : 'families have'} moved out`}
          </p>
        </div>
        {tenancies.length > 0 && (
          <label className="relative w-full sm:w-80">
            <span className="sr-only">Search past tenants</span>
            <Search size={18} aria-hidden="true" className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Name, phone, room or house"
              className="block min-h-12 w-full rounded-lg border border-slate-300 bg-white pr-4 pl-11 focus:border-brand-600 focus:ring-4 focus:ring-brand-100 focus:outline-none"
            />
          </label>
        )}
      </div>

      <ErrorBox
        error={error}
        action={
          <Button size="sm" variant="secondary" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />

      {isPending && <div className="h-36 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200/70" />}

      {!isPending && !error && tenancies.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-navy-900 text-amber-300 shadow-lg shadow-navy-900/20">
            <History size={26} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-extrabold text-navy-900">No one has moved out yet</h2>
          <p className="mt-1 text-slate-500">When a family moves out, their records and full account stay here.</p>
        </div>
      )}

      {needle && shown.length === 0 && tenancies.length > 0 && (
        <p className="rounded-xl bg-white px-4 py-6 text-center text-slate-500 ring-1 ring-slate-200">
          No past tenant matches “{query.trim()}”.
        </p>
      )}

      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((tenancy) => (
          <li key={tenancy._id}>
            <PastTenantCard tenancy={tenancy} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function PastTenantCard({ tenancy }) {
  const { tenant, room, house, settlement } = tenancy;
  return (
    <Link
      to={`/tenants/${tenancy._id}`}
      className="group flex h-full flex-col rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-600"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-slate-200 text-sm font-black text-slate-600">
          {initials(tenant?.name ?? '?')}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-extrabold text-navy-900">{tenant?.name}</p>
          <p className="flex items-center gap-1 text-sm text-slate-500">
            <Phone size={13} aria-hidden="true" />
            {formatPhone(tenant?.phone)}
          </p>
        </div>
        <ChevronRight size={18} className="text-slate-300 transition group-hover:text-navy-900" aria-hidden="true" />
      </div>

      <p className="mt-3 text-xs font-semibold">
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">
          {room?.name} · {house?.name}
        </span>
      </p>

      <div className="mt-auto flex items-end justify-between gap-3 pt-3 text-sm">
        <p className="text-slate-600">
          {formatDay(tenancy.startDate, 'D MMM YY')} – {formatDay(tenancy.lastDate, 'D MMM YY')}
        </p>
        <p className="text-right text-xs text-slate-500">
          {settlement?.refundAmount > 0 ? (
            <>
              Refunded <span className="font-bold text-emerald-700">{formatRupees(settlement.refundAmount)}</span>
            </>
          ) : (
            'No refund'
          )}
        </p>
      </div>
    </Link>
  );
}
