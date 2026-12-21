import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw, X } from 'lucide-react';

/** Re-check for a new version every hour while the app stays open. */
const UPDATE_CHECK_MS = 60 * 60 * 1000;

/**
 * Registers the service worker and, when a new version has been deployed,
 * shows a small card asking the user to reload (never reloads on its own).
 * Same as the HRMS portal.
 */
export function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      window.setInterval(() => {
        if (navigator.onLine) registration.update().catch(() => {});
      }, UPDATE_CHECK_MS);
    },
  });

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      // phones: above the bottom tab bar; large screens: bottom-right corner
      className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl motion-safe:animate-sheet-up sm:left-auto sm:w-80 lg:right-6 lg:bottom-6 print:hidden"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-navy-900 text-amber-300">
        <RefreshCw size={16} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-slate-900">Update available</p>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
          A new version of Rent Manager is ready. Save your work, then reload.
        </p>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => updateServiceWorker(true)}
            className="rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-navy-800"
          >
            Reload now
          </button>
          <button
            type="button"
            onClick={() => setNeedRefresh(false)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
          >
            Later
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setNeedRefresh(false)}
        aria-label="Dismiss"
        className="-m-1 rounded-md p-1 text-slate-400 transition hover:text-slate-600"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
