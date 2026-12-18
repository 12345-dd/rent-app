import { ChevronDown, LogOut } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { initials } from '../../utils/initials';


/**
 * Avatar button that opens a small menu with the user's name and "Log out".
 * Closes on a click outside, or on Escape.
 */
export function UserMenu() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="Account menu"
        className="flex items-center gap-2 rounded-full bg-white py-1 pr-2 pl-1 text-slate-800 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md sm:pr-3"
      >
        <span className="grid size-9 place-items-center rounded-full bg-linear-to-tr from-navy-900 to-brand-800 text-sm font-extrabold text-amber-300">
          {initials(user?.name)}
        </span>
        <span className="hidden max-w-32 truncate text-sm font-semibold sm:inline">{user?.name}</span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          id={menuId}
          className="absolute right-0 mt-2 w-64 origin-top-right overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl ring-1 shadow-brand-950/20 ring-slate-200 motion-safe:animate-pop-in"
        >
          <div className="flex items-center gap-3 bg-slate-50 px-4 py-4">
            <span className="grid size-11 place-items-center rounded-full bg-navy-900 font-extrabold text-amber-400 shadow-md shadow-navy-900/25">
              {initials(user?.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-bold">{user?.name}</p>
              <p className="text-sm text-slate-500">Logged in</p>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left font-semibold text-red-600 hover:bg-red-50"
          >
            <LogOut size={20} aria-hidden="true" />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
