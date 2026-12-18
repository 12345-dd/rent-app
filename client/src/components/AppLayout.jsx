import { useEffect, useState } from 'react';
import { Outlet } from 'react-router';
import { Sidebar } from './nav/Sidebar';
import { TopBar } from './nav/TopBar';

const COLLAPSED_KEY = 'rm.sidebarCollapsed';

/**
 * Screen layout after login: sidebar on the left, top bar + page on the right.
 * Only the page area scrolls; the sidebar and top bar stay in place.
 */
export function AppLayout() {
  // Drawer open/closed on small screens.
  const [menuOpen, setMenuOpen] = useState(false);
  // Icon-only sidebar on large screens; remembered between visits.
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === '1');

  const toggleCollapsed = () => {
    const next = !collapsed;
    localStorage.setItem(COLLAPSED_KEY, next ? '1' : '0');
    setCollapsed(next);
  };

  // Escape closes the drawer.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#f4f6fa]">
      {/* dark overlay behind the drawer (small screens) */}
      {menuOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-[1px] lg:hidden"
        />
      )}

      <Sidebar
        open={menuOpen}
        collapsed={collapsed}
        onClose={() => setMenuOpen(false)}
        onToggleCollapsed={toggleCollapsed}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenMenu={() => setMenuOpen(true)} />
        <main className="flex-1 overflow-x-hidden overflow-y-auto">
          <div className="w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
