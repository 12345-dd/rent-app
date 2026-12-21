import { LayoutGrid, LogOut, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink } from 'react-router';
import { roleLabel, useAuth } from '../../modules/auth';
import { initials } from '../../shared/utils/initials';
import { InstallAppButton } from '../../shared/pwa/InstallApp';
import { NAV_SECTIONS } from './navItems';
import { useLogOut } from './useLogOut';

const ALL_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);

/**
 * Phones and tablets: a bottom tab bar with the main sections, plus a
 * "Menu" tab that opens a bottom sheet (profile, every page, log out).
 * Bottom = where the thumb reaches.
 */
export function MobileNav() {
  const [sheetOpen, setSheetOpen] = useState(false);

  // Escape closes the sheet.
  useEffect(() => {
    if (!sheetOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [sheetOpen]);

  return (
    <>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_-8px_rgba(2,12,27,0.12)] backdrop-blur-lg lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {ALL_ITEMS.slice(0, 4).map((item) => (
            <li key={item.label}>
              <BottomTab item={item} />
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              aria-expanded={sheetOpen}
              aria-haspopup="dialog"
              className="flex w-full flex-col items-center gap-1 py-2 text-slate-500 hover:text-slate-800"
            >
              <span className="grid h-8 w-12 place-items-center rounded-full">
                <LayoutGrid size={22} aria-hidden="true" />
              </span>
              <span className="text-[0.7rem] font-bold">Menu</span>
            </button>
          </li>
        </ul>
      </nav>

      {sheetOpen && <MenuSheet onClose={() => setSheetOpen(false)} />}
    </>
  );
}

/** One tab of the bottom bar (greyed out if the section isn't built yet). */
function BottomTab({ item }) {
  const { icon: Icon, to, end, soon } = item;
  const label = item.short ?? item.label;

  if (soon) {
    return (
      <span aria-disabled="true" className="flex flex-col items-center gap-1 py-2 text-slate-300">
        <span className="grid h-8 w-12 place-items-center">
          <Icon size={22} aria-hidden="true" />
        </span>
        <span className="text-[0.7rem] font-semibold">{label}</span>
        <span className="sr-only">(coming soon)</span>
      </span>
    );
  }

  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex flex-col items-center gap-1 py-2 transition ${
          isActive ? 'text-navy-900' : 'text-slate-500 hover:text-slate-800'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={`grid h-8 w-12 place-items-center rounded-full transition ${
              isActive ? 'bg-navy-900 text-amber-400 shadow-md shadow-navy-900/25' : ''
            }`}
          >
            <Icon size={22} aria-hidden="true" />
          </span>
          <span className="text-[0.7rem] font-bold">{label}</span>
        </>
      )}
    </NavLink>
  );
}

/** Sheet that slides up from the bottom with the profile, all pages and log out. */
function MenuSheet({ onClose }) {
  const { user } = useAuth();
  const logOut = useLogOut();

  return (
    <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/50 backdrop-blur-[1px] motion-safe:animate-fade-in"
      />

      <div className="absolute inset-x-0 bottom-0 mx-auto max-h-[85dvh] max-w-lg overflow-y-auto rounded-t-3xl bg-white px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl motion-safe:animate-sheet-up">
        {/* grab handle */}
        <div aria-hidden="true" className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200" />

        {/* profile */}
        <div className="flex items-center gap-3 rounded-2xl bg-linear-to-br from-navy-800 via-navy-900 to-navy-950 p-4 text-white">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 font-black text-amber-300 ring-1 ring-amber-400/40">
            {initials(user?.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{user?.name}</p>
            <p className="text-xs text-slate-300">{roleLabel(user)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* every page, grouped like the sidebar */}
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="mt-5">
            <p className="mb-2 px-1 text-[10.5px] font-bold tracking-[0.12em] text-slate-400 uppercase">
              {section.title}
            </p>
            <ul className="grid grid-cols-3 gap-2">
              {section.items.map(({ label, icon: Icon, to, end, soon }) => (
                <li key={label}>
                  {soon ? (
                    <span
                      aria-disabled="true"
                      className="flex h-full flex-col items-center gap-1.5 rounded-2xl border border-slate-100 bg-slate-50 px-2 py-3 text-center text-slate-400"
                    >
                      <Icon size={22} className="text-slate-300" aria-hidden="true" />
                      <span className="text-xs leading-tight font-semibold">{label}</span>
                      <span className="rounded-md bg-slate-200/70 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-slate-500 uppercase">
                        Soon
                      </span>
                    </span>
                  ) : (
                    <NavLink
                      to={to}
                      end={end}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex h-full flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-center transition ${
                          isActive
                            ? 'border-navy-900 bg-navy-900 text-white shadow-md shadow-navy-900/25'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            size={22}
                            className={isActive ? 'text-amber-300' : 'text-navy-900'}
                            aria-hidden="true"
                          />
                          <span className="text-xs leading-tight font-bold">{label}</span>
                        </>
                      )}
                    </NavLink>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}

        <InstallAppButton variant="menu" onOpen={onClose} />

        <button
          type="button"
          onClick={logOut}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50 py-3 font-bold text-red-600 transition hover:bg-red-100"
        >
          <LogOut size={18} aria-hidden="true" />
          Log out
        </button>
      </div>
    </div>
  );
}
