import dayjs from 'dayjs';
import { ArrowRight, FileText } from 'lucide-react';
import { Link } from 'react-router';
import { currentMonth, lastMonth, monthName } from '../../../shared/utils/date';

/**
 * A link to the month-end report. On the last two days of the month (30th and
 * 31st, or 27th and 28th in February) it is highlighted, because that is when
 * the month's report is saved as a PDF. In the first days of a month, last
 * month's report is offered too.
 */
export function MonthEndReport() {
  const today = dayjs();
  const daysLeft = today.daysInMonth() - today.date(); // 0 on the last day
  const monthEnd = daysLeft <= 1;
  const month = currentMonth();

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 ring-1 sm:px-5 ${
        monthEnd ? 'bg-amber-50 ring-amber-300' : 'bg-white shadow-sm ring-slate-200/70'
      }`}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${monthEnd ? 'bg-amber-400 text-navy-950' : 'bg-brand-50 text-brand-700'}`}>
          <FileText size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="font-bold text-navy-900">
            {monthEnd
              ? `${monthName(month)} ends ${daysLeft === 0 ? 'today' : 'tomorrow'}: save the month-end report`
              : 'Month-end report'}
          </p>
          <p className="text-sm text-slate-600">Who paid the rent, who still owes, and the money received, as a PDF.</p>
        </div>
      </div>
      <div className="flex w-full gap-2 sm:w-auto">
        {today.date() <= 5 && (
          <Link
            to={`/report?month=${lastMonth()}`}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl px-4 text-sm font-bold text-navy-900 ring-1 ring-slate-300 hover:bg-slate-50 sm:flex-none"
          >
            {monthName(lastMonth())}
          </Link>
        )}
        <Link
          to={`/report?month=${month}`}
          className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold sm:flex-none ${
            monthEnd ? 'bg-navy-900 text-white hover:bg-navy-800' : 'bg-brand-50 text-brand-700 hover:bg-brand-100'
          }`}
        >
          {monthName(month)} report
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
