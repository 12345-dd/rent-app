import { useState } from 'react';
import { Outlet } from 'react-router';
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
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === '1');

  const toggleCollapsed = () => {
    const next = !collapsed;
    localStorage.setItem(COLLAPSED_KEY, next ? '1' : '0');
    setCollapsed(next);
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#f4f6fa]">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        {/* `relative` keeps visually-hidden inputs (absolutely positioned) inside this scroll area;
            without it they are placed relative to the whole page and make the page itself scroll. */}
        <main className="relative flex-1 overflow-x-hidden overflow-y-auto">
          {/* extra bottom space on small screens so the bottom bar never covers content */}
          <div className="w-full px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </div>
        </main>
      </div>

      <MobileNav />
    </div>
  );
}
