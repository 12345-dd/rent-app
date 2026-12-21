import { ArrowLeft, CalendarDays, FileDown } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { Button } from '../../shared/ui/Button';
import { ErrorBox } from '../../shared/ui/ErrorBox';
import { Logo } from '../../shared/ui/Logo';
import { TextField } from '../../shared/ui/TextField';
import { currentMonth, formatDay, formatLongDate, formatMonth, monthName } from '../../shared/utils/date';
import { formatRupees } from '../../shared/utils/money';
import { floorLabel } from '../houses';
import { useMonthlyReport } from './queries';

const STATUS = {
  paid: { label: 'Paid', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  part: { label: 'Part paid', className: 'bg-amber-50 text-amber-800 ring-amber-200' },
  unpaid: { label: 'Not paid', className: 'bg-red-50 text-red-700 ring-red-200' },
  settled: { label: 'Moved out', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
  none: { label: 'No bill', className: 'bg-slate-100 text-slate-500 ring-slate-200' },
};

const MODE = { cash: 'Cash', upi: 'UPI' };

/**
 * GET /report?month=2026-12: the month-end report (who paid the rent, who
 * still owes, the money received), shown as an A4 document. "Save as PDF"
 * opens the browser's print dialog, where "Save as PDF" is a destination.
 */
export function ReportPage() {
  const [params, setParams] = useSearchParams();
  const thisMonth = currentMonth();
  const month = /^\d{4}-\d{2}$/.test(params.get('month') ?? '') && params.get('month') <= thisMonth ? params.get('month') : thisMonth;
  const { data, isPending, error } = useMonthlyReport(month);

  return (
    <section className="mx-auto max-w-4xl space-y-4 print:max-w-none print:space-y-0">
      <div className="space-y-3 print:hidden">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-navy-900">
          <ArrowLeft size={16} aria-hidden="true" />
          Dashboard
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
          <TextField
            label="Report for"
            type="month"
            icon={CalendarDays}
            max={thisMonth}
            className="w-full sm:w-64"
            value={month}
            onChange={(e) => e.target.value && setParams({ month: e.target.value }, { replace: true })}
          />
          <div className="w-full sm:w-auto">
            <Button variant="accent" fullWidth onClick={() => window.print()} disabled={!data}>
              <FileDown size={18} aria-hidden="true" />
              Save as PDF
            </Button>
            <p className="mt-1 text-xs text-slate-500">In the print window, choose "Save as PDF".</p>
          </div>
        </div>
      </div>

      <ErrorBox error={error} />
      {isPending && <div className="h-96 animate-pulse rounded-2xl bg-navy-900/10" />}
      {data && <Report report={data} />}
    </section>
  );
}

/** The report itself: what is printed. */
function Report({ report }) {
  const { month, totals, families, payments } = report;
  const toCollect = families.filter((f) => f.unpaid > 0);
  const houses = [...new Set(families.map((f) => f.house.name))];

  return (
    <article className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 [page:report] print:overflow-visible print:rounded-none print:shadow-none print:ring-0">
      <header className="relative overflow-hidden bg-navy-900 px-6 py-7 text-white sm:px-10 print:px-[14mm] print:py-[9mm]">
        <div aria-hidden="true" className="absolute -right-16 -bottom-24 size-72 rounded-full bg-brand-500/25 blur-2xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between print:flex-row print:items-start print:justify-between">
          <Logo tone="light" size="sm" />
          <div className="sm:text-right print:text-right">
            <p className="text-xs font-bold tracking-[0.2em] text-amber-300 uppercase">Month-end report</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{formatMonth(month)}</h1>
            <p className="mt-1 text-sm text-white/70">Made on {formatLongDate(report.today)}</p>
          </div>
        </div>
      </header>
      <div aria-hidden="true" className="h-1.5 bg-linear-to-r from-amber-300 via-amber-400 to-amber-500" />

      <div className="space-y-8 px-6 py-7 sm:px-10 print:space-y-6 print:px-[14mm] print:py-[8mm]">
        <p className="text-sm text-slate-600">
          Rent collected in {monthName(month)}: the bills due in {monthName(month)} and the money received during {monthName(month)}.
        </p>

        {/* Key figures */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 print:grid-cols-3">
          <Figure
            label="Families paid"
            value={`${totals.paidFamilies} of ${totals.livingBilled}`}
            note={
              totals.movedOut > 0
                ? `+ ${totals.movedOut} moved out, settled from deposit`
                : `${totals.families} living here now`
            }
          />
          <Figure label={`Billed for ${monthName(month)}`} value={formatRupees(totals.billed)} note={`${totals.bills} ${totals.bills === 1 ? 'bill' : 'bills'}`} />
          <Figure
            label="Paid of these bills"
            value={formatRupees(totals.paid)}
            note={totals.fromDeposit > 0 ? `+ ${formatRupees(totals.fromDeposit)} from deposit` : 'Oldest dues paid first'}
            tone="good"
          />
          <Figure
            label="Still unpaid"
            value={formatRupees(totals.unpaid)}
            note={totals.owed > totals.unpaid ? `${formatRupees(totals.owed)} owed in all, with older months` : 'Of these bills'}
            tone={totals.unpaid > 0 ? 'bad' : 'good'}
          />
          <Figure
            label={`Received in ${monthName(month)}`}
            value={formatRupees(totals.received)}
            note={`Cash ${formatRupees(totals.receivedByMode.cash)} · UPI ${formatRupees(totals.receivedByMode.upi)}`}
          />
          <Figure label="Deposits held" value={formatRupees(totals.deposits)} note={totals.advance > 0 ? `${formatRupees(totals.advance)} paid ahead` : 'From families living here'} />
        </div>

        {/* Who still has to pay */}
        <div className={`rounded-xl p-4 ring-1 break-inside-avoid ${toCollect.length ? 'bg-red-50 ring-red-200' : 'bg-emerald-50 ring-emerald-200'}`}>
          {toCollect.length === 0 ? (
            <p className="font-bold text-emerald-800">Everyone has paid their {monthName(month)} bill.</p>
          ) : (
            <>
              <p className="font-bold text-red-800">
                Still to collect: {formatRupees(totals.unpaid)} from {toCollect.length} {toCollect.length === 1 ? 'family' : 'families'}
              </p>
              <ul className="mt-2 grid gap-x-6 gap-y-1 text-sm text-red-900 sm:grid-cols-2 print:grid-cols-2">
                {toCollect.map((f) => (
                  <li key={f.tenancy} className="flex justify-between gap-3">
                    <span>
                      {f.tenant.name} · {f.room.name}, {f.house.name}
                      {f.late && <span className="font-semibold"> · late</span>}
                    </span>
                    <span className="font-bold">{formatRupees(f.unpaid)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {/* Every family */}
        <div>
          <h2 className="text-lg font-extrabold text-navy-900">Every family</h2>
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="border-b-2 border-navy-900 text-left text-xs font-bold tracking-wide text-slate-500 uppercase">
                <th className="py-2 pr-2">Family</th>
                <th className="hidden py-2 pr-2 sm:table-cell print:table-cell">Bill</th>
                <th className="py-2 pr-2 text-right">Amount</th>
                <th className="py-2 pr-2 text-right">Paid</th>
                <th className="hidden py-2 pr-2 text-right sm:table-cell print:table-cell">Owes in all</th>
                <th className="py-2 text-right">Status</th>
              </tr>
            </thead>
            {houses.map((house) => {
              const rows = families.filter((f) => f.house.name === house);
              return (
                <tbody key={house} className="break-inside-avoid">
                  <tr>
                    <th colSpan={6} className="bg-slate-50 px-2 py-1.5 text-left text-xs font-bold tracking-wide text-navy-900 uppercase">
                      {house} · {rows.filter((r) => !r.movedOut).length} living here
                    </th>
                  </tr>
                  {rows.map((f) => (
                    <tr key={f.tenancy} className="border-b border-slate-100 align-top">
                      <td className="py-2 pr-2">
                        <p className="font-semibold text-slate-900">{f.tenant.name}</p>
                        <p className="text-xs text-slate-500">
                          {f.room.name} · {floorLabel(f.room.floor)}
                        </p>
                      </td>
                      <td className="hidden py-2 pr-2 text-slate-600 sm:table-cell print:table-cell">
                        {f.bills.length === 0
                          ? '—'
                          : f.bills.map((b) => (
                              <span key={b.month + (b.number ?? '')} className="block">
                                {b.number ? `#${b.number} · ` : ''}
                                {monthName(b.month)}
                                <span className="text-xs text-slate-400"> · due {formatDay(b.dueDate, 'D MMM')}</span>
                              </span>
                            ))}
                      </td>
                      <td className="py-2 pr-2 text-right tabular-nums">{f.billed ? formatRupees(f.billed) : '—'}</td>
                      <td className="py-2 pr-2 text-right font-semibold text-emerald-700 tabular-nums">{f.paid ? formatRupees(f.paid) : '—'}</td>
                      <td className={`hidden py-2 pr-2 text-right tabular-nums sm:table-cell print:table-cell ${f.balance > 0 ? 'font-bold text-red-700' : 'text-slate-500'}`}>
                        {f.balance > 0 ? formatRupees(f.balance) : f.balance < 0 ? `${formatRupees(-f.balance)} ahead` : '—'}
                      </td>
                      <td className="py-2 text-right">
                        <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap ring-1 ${STATUS[f.status].className}`}>
                          {STATUS[f.status].label}
                        </span>
                        {f.status === 'settled' && <span className="block text-xs text-slate-500">from deposit</span>}
                        {f.late && <span className="block text-xs font-semibold text-red-600">late</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              );
            })}
            <tbody className="break-inside-avoid">
              <tr className="border-t-2 border-navy-900 font-bold text-navy-900">
                <td className="py-2 pr-2">Total</td>
                <td className="hidden sm:table-cell print:table-cell" />
                <td className="py-2 pr-2 text-right tabular-nums">{formatRupees(totals.billed)}</td>
                <td className="py-2 pr-2 text-right text-emerald-700 tabular-nums">{formatRupees(totals.paid)}</td>
                <td className="hidden py-2 pr-2 text-right tabular-nums sm:table-cell print:table-cell">{formatRupees(totals.owed)}</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>

        {/* Money received */}
        <div>
          <h2 className="text-lg font-extrabold text-navy-900">
            Money received in {monthName(month)} <span className="text-slate-400">({payments.length})</span>
          </h2>
          {payments.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">No payments were recorded in {monthName(month)}.</p>
          ) : (
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="border-b-2 border-navy-900 text-left text-xs font-bold tracking-wide text-slate-500 uppercase">
                  <th className="py-2 pr-2">Date</th>
                  <th className="py-2 pr-2">Family</th>
                  <th className="hidden py-2 pr-2 sm:table-cell print:table-cell">Mode</th>
                  <th className="hidden py-2 pr-2 sm:table-cell print:table-cell">Received by</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p._id} className="border-b border-slate-100 align-top break-inside-avoid">
                    <td className="py-2 pr-2 whitespace-nowrap text-slate-600">{formatDay(p.paidOn, 'D MMM')}</td>
                    <td className="py-2 pr-2">
                      <p className="font-semibold text-slate-900">{p.tenant ?? '—'}</p>
                      <p className="text-xs text-slate-500">
                        {[p.room, p.house].filter(Boolean).join(', ')}
                        <span className="sm:hidden print:hidden"> · {MODE[p.mode] ?? p.mode}</span>
                      </p>
                    </td>
                    <td className="hidden py-2 pr-2 sm:table-cell print:table-cell">{MODE[p.mode] ?? p.mode}</td>
                    <td className="hidden py-2 pr-2 text-slate-600 sm:table-cell print:table-cell">{p.receivedBy ?? '—'}</td>
                    <td className="py-2 text-right font-semibold tabular-nums">{formatRupees(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
              <tbody className="break-inside-avoid">
                <tr className="border-t-2 border-navy-900 font-bold text-navy-900">
                  <td className="py-2 pr-2" colSpan={2}>
                    Total
                  </td>
                  <td className="hidden sm:table-cell print:table-cell" />
                  <td className="hidden sm:table-cell print:table-cell" />
                  <td className="py-2 text-right tabular-nums">{formatRupees(totals.received)}</td>
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>

      <footer className="flex items-center justify-between gap-4 border-t border-slate-100 bg-slate-50 px-6 py-3 text-xs text-slate-500 sm:px-10 print:px-[14mm]">
        <span>Rent Manager · month-end report</span>
        <span>{formatMonth(month)}</span>
      </footer>
    </article>
  );
}

function Figure({ label, value, note, tone }) {
  const color = tone === 'good' ? 'text-emerald-700' : tone === 'bad' ? 'text-red-700' : 'text-navy-900';
  return (
    <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 break-inside-avoid">
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className={`mt-1 text-xl font-extrabold tracking-tight tabular-nums ${color}`}>{value}</p>
      {note && <p className="mt-0.5 text-xs text-slate-500">{note}</p>}
    </div>
  );
}
