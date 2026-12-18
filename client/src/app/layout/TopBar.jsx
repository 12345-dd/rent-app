import { CalendarDays } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { formatLongDate } from '../../shared/utils/date';
import { Logo } from '../../shared/ui/Logo';
import { pageTitle } from './navItems';
import { useAuth } from '../../modules/auth';
import { initials } from '../../shared/utils/initials';

/** Bar above the page: logo (small screens), page title, date and who is logged in. */
export function TopBar() {
  const { pathname } = useLocation();
  const { user } = useAuth();

  return (
    <header className="z-10 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 shadow-2xs backdrop-blur-xs sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        {/* the sidebar has the logo on large screens */}
        <Link to="/" aria-label="Rent Manager home" className="rounded-lg lg:hidden">
          <Logo showName={false} />
        </Link>
        <p className="truncate text-lg font-extrabold text-navy-900">{pageTitle(pathname)}</p>
      </div>

      <div className="flex items-center gap-3">
        <p className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 md:flex">
          <CalendarDays size={15} className="text-navy-900" aria-hidden="true" />
          {formatLongDate()}
        </p>
        {/* just who is logged in; log out is in the sidebar (desktop) or Menu (phones) */}
        <div className="flex items-center gap-2.5">
          <span
            title={user?.name}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-linear-to-tr from-navy-900 to-brand-800 text-sm font-extrabold text-amber-300 shadow-sm"
          >
            {initials(user?.name)}
          </span>
          <span className="hidden max-w-40 truncate text-sm font-bold text-slate-800 sm:inline">
            {user?.name}
          </span>
        </div>
      </div>
    </header>
  );
}
