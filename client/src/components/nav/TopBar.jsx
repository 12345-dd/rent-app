import { CalendarDays, Menu } from 'lucide-react';
import { useLocation } from 'react-router';
import { formatLongDate } from '../../utils/date';
import { pageTitle } from './navItems';
import { UserMenu } from './UserMenu';

/** Bar above the page: menu button (small screens), page title, date and account menu. */
export function TopBar({ onOpenMenu }) {
  const { pathname } = useLocation();

  return (
    <header className="z-10 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 shadow-2xs backdrop-blur-xs sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          className="-ml-1.5 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 lg:hidden"
        >
          <Menu size={22} aria-hidden="true" />
        </button>
        <p className="truncate text-lg font-extrabold text-navy-900">{pageTitle(pathname)}</p>
      </div>

      <div className="flex items-center gap-3">
        <p className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 md:flex">
          <CalendarDays size={15} className="text-navy-900" aria-hidden="true" />
          {formatLongDate()}
        </p>
        <UserMenu />
      </div>
    </header>
  );
}
