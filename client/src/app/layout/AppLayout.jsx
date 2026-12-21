import { useState } from 'react';
import { WifiOff } from 'lucide-react';
import { Outlet } from 'react-router';
import { useOnline } from '../../shared/pwa/useOnline';
import { MobileNav } from './MobileNav';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

const COLLAPSED_KEY = 'rm.sidebarCollapsed';

/**
 * Screen layout after login. Large screens: sidebar on the left, top bar + page
 * on the right. Phones/tablets: top bar, page, and a bottom tab bar (MobileNav).
 * Only the page area scrolls; the sidebar and top bar stay in place.
 */
export function AppLayout() {
  // Icon-only sidebar on large screens; remembered between visits.
  const online = useOnline();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === '1');

  const toggleCollapsed = () => {
    const next = !collapsed;
    localStorage.setItem(COLLAPSED_KEY, next ? '1' : '0');
    setCollapsed(next);
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#f4f6fa] print:block print:h-auto print:overflow-visible print:bg-white">
      {/* print:hidden: when printing a bill, only the page content is printed. */}
      <div className="contents print:hidden">
        <Sidebar collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col print:block">
        <div className="contents print:hidden">
          <TopBar />
          {!online && (
            <p
              role="status"
              className="flex items-center justify-center gap-2 bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-900"
            >
              <WifiOff size={16} className="shrink-0" aria-hidden="true" />
              No internet. Figures can't load or be saved until you're back online.
            </p>
          )}
        </div>
        {/* `relative` keeps visually-hidden inputs (absolutely positioned) inside this scroll area;
            without it they are placed relative to the whole page and make the page itself scroll. */}
        <main className="relative flex-1 overflow-x-hidden overflow-y-auto print:overflow-visible">
          {/* extra bottom space on small screens so the bottom bar never covers content */}
          <div className="w-full px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:py-8 print:p-0">
            <Outlet />
          </div>
        </main>
      </div>

      <div className="contents print:hidden">
        <MobileNav />
      </div>
    </div>
  );
}
