import { LogOut, PanelLeftClose } from 'lucide-react';
import { Link, NavLink } from 'react-router';
import { roleLabel, useAuth } from '../../modules/auth';
import { initials } from '../../shared/utils/initials';
import { Logo } from '../../shared/ui/Logo';
import { InstallAppButton } from '../../shared/pwa/InstallApp';
import { NAV_SECTIONS } from './navItems';
import { useLogOut } from './useLogOut';

/**
 * Left sidebar, large screens only (phones use MobileNav).
 * Can be collapsed to an icon-only strip; when collapsed, clicking the
 * logo expands it again.
 */
export function Sidebar({ collapsed, onToggleCollapsed }) {
  const { user } = useAuth();
  const logOut = useLogOut();

  return (
    <aside
      aria-label="Sidebar"
      className={`hidden h-dvh shrink-0 flex-col overflow-hidden border-r border-slate-200/80 bg-white transition-[width] duration-300 lg:flex ${
        collapsed ? 'w-20' : 'w-[264px]'
      }`}
    >
      {/* header: logo + collapse button */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-slate-100 ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        {collapsed ? (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="rounded-lg transition hover:scale-105 hover:brightness-110"
          >
            <Logo showName={false} />
          </button>
        ) : (
          <>
            <Link to="/" aria-label="Rent Manager home" className="rounded-lg">
              <Logo />
            </Link>
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <PanelLeftClose size={18} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {/* navigation */}
      <nav aria-label="Main" className="flex-1 overflow-x-hidden overflow-y-auto px-3 py-4">
        {NAV_SECTIONS.map((section, index) => (
          <div key={section.title} className={index > 0 ? 'mt-6' : ''}>
            <p
              className={`mb-2 px-3.5 text-[10.5px] font-bold tracking-[0.12em] text-slate-400 uppercase ${
                collapsed ? 'sr-only' : ''
              }`}
            >
              {section.title}
            </p>
            <ul className="space-y-1">
              {section.items.map((item) => (
                <li key={item.label}>
                  <SidebarItem item={item} collapsed={collapsed} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* footer: profile card */}
      <div className="shrink-0 border-t border-slate-100 p-3">
        <InstallAppButton variant="sidebar" collapsed={collapsed} />
        <div
          className={`flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50 ${
            collapsed ? 'justify-center p-1.5' : 'p-2.5'
          }`}
        >
          <span
            title={user?.name}
            className="grid size-9 shrink-0 place-items-center rounded-lg bg-linear-to-tr from-navy-900 to-brand-800 text-xs font-black text-amber-300 shadow-sm"
          >
            {initials(user?.name)}
          </span>
          {!collapsed && (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] leading-tight font-bold text-slate-900">
                  {user?.name}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">{roleLabel(user)}</p>
              </div>
              <button
                type="button"
                onClick={logOut}
                aria-label="Log out"
                title="Log out"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
              >
                <LogOut size={17} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}

/** One sidebar link (or a greyed-out "Soon" entry). */
function SidebarItem({ item, collapsed }) {
  const { label, icon: Icon, to, end, soon } = item;
  const base = `flex min-h-11 w-full items-center gap-3 rounded-lg text-[13.5px] font-semibold transition ${
    collapsed ? 'justify-center' : 'px-3.5'
  }`;
  const text = <span className={`flex-1 truncate ${collapsed ? 'sr-only' : ''}`}>{label}</span>;

  if (soon) {
    return (
      <span
        aria-disabled="true"
        title={collapsed ? `${label} (coming soon)` : 'Coming soon'}
        className={`${base} cursor-not-allowed text-slate-400`}
      >
        <Icon size={17} className="shrink-0 text-slate-300" aria-hidden="true" />
        {text}
        {!collapsed && (
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-slate-500 uppercase">
            Soon
          </span>
        )}
      </span>
    );
  }

  return (
    <NavLink
      to={to}
      end={end}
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
