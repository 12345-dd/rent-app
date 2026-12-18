import { LogOut, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { Link, NavLink } from 'react-router';
import { useAuth } from '../../hooks/useAuth';
import { initials } from '../../utils/initials';
import { Logo } from '../Logo';
import { NAV_SECTIONS } from './navItems';

/**
 * Left sidebar.
 * - Large screens: always visible; can be collapsed to an icon-only strip.
 * - Smaller screens: a drawer that slides in over the page (`open`).
 */
export function Sidebar({ open, collapsed, onClose, onToggleCollapsed }) {
  const { user, signOut } = useAuth();

  return (
    <aside
      aria-label="Sidebar"
      className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-[264px] shrink-0 flex-col overflow-hidden border-r border-slate-200/80 bg-white shadow-xl transition-[width,translate] duration-300 lg:static lg:translate-x-0 lg:shadow-none ${
        open ? 'translate-x-0' : '-translate-x-full'
      } ${collapsed ? 'lg:w-20' : 'lg:w-[264px]'}`}
    >
      {/* header: logo + collapse / close buttons */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-slate-100 px-4 ${
          collapsed ? 'lg:justify-center lg:px-2' : 'justify-between'
        }`}
      >
        <Link to="/" onClick={onClose} aria-label="Rent Manager home" className="rounded-lg">
          {/* icon only when collapsed (large screens) */}
          <span className={collapsed ? 'lg:hidden' : ''}>
            <Logo />
          </span>
          {collapsed && (
            <span className="hidden lg:inline">
              <Logo showName={false} />
            </span>
          )}
        </Link>
        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="hidden rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 lg:inline-flex"
          >
            <PanelLeftClose size={18} aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      {/* navigation */}
      <nav aria-label="Main" className="flex-1 overflow-x-hidden overflow-y-auto px-3 py-4">
        {NAV_SECTIONS.map((section, index) => (
          <div key={section.title} className={index > 0 ? 'mt-6' : ''}>
            <p
              className={`mb-2 px-3.5 text-[10.5px] font-bold tracking-[0.12em] text-slate-400 uppercase ${
                collapsed ? 'lg:sr-only' : ''
              }`}
            >
              {section.title}
            </p>
            <ul className="space-y-1">
              {section.items.map((item) => (
                <li key={item.label}>
                  <SidebarItem item={item} collapsed={collapsed} onNavigate={onClose} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* footer: expand button (collapsed) + profile card */}
      <div className="shrink-0 space-y-2 border-t border-slate-100 p-3">
        {collapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="hidden w-full justify-center rounded-lg py-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 lg:flex"
          >
            <PanelLeftOpen size={18} aria-hidden="true" />
          </button>
        )}
        <div
          className={`flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50 p-2.5 ${
            collapsed ? 'lg:justify-center lg:p-1.5' : ''
          }`}
        >
          <span
            title={user?.name}
            className="grid size-9 shrink-0 place-items-center rounded-lg bg-linear-to-tr from-navy-900 to-brand-800 text-xs font-black text-amber-300 shadow-sm"
          >
            {initials(user?.name)}
          </span>
          <div className={`min-w-0 flex-1 ${collapsed ? 'lg:hidden' : ''}`}>
            <p className="truncate text-[13px] leading-tight font-bold text-slate-900">
              {user?.name}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-slate-500">Family member</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            aria-label="Log out"
            title="Log out"
            className={`rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 ${
              collapsed ? 'lg:hidden' : ''
            }`}
          >
            <LogOut size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}

/** One sidebar link (or a greyed-out "Soon" entry). */
function SidebarItem({ item, collapsed, onNavigate }) {
  const { label, icon: Icon, to, end, soon } = item;
  const base = `flex min-h-11 w-full items-center gap-3 rounded-lg px-3.5 text-[13.5px] font-semibold transition ${
    collapsed ? 'lg:justify-center lg:px-0' : ''
  }`;
  const text = <span className={`flex-1 truncate ${collapsed ? 'lg:sr-only' : ''}`}>{label}</span>;

  if (soon) {
    return (
      <span
        aria-disabled="true"
        title={collapsed ? `${label} (coming soon)` : 'Coming soon'}
        className={`${base} cursor-not-allowed text-slate-400`}
      >
        <Icon size={17} className="shrink-0 text-slate-300" aria-hidden="true" />
        {text}
        <span
          className={`rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-slate-500 uppercase ${
            collapsed ? 'lg:hidden' : ''
          }`}
        >
          Soon
        </span>
      </span>
    );
  }

  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        `${base} ${
          isActive
            ? 'border-l-4 border-amber-400 bg-linear-to-r from-navy-900 to-[#0f3d75] font-bold text-white shadow-sm'
            : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            size={17}
            className={`shrink-0 ${isActive ? 'text-amber-300' : 'text-slate-400'}`}
            aria-hidden="true"
          />
          {text}
        </>
      )}
    </NavLink>
  );
}
