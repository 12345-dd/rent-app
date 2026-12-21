import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Download, EllipsisVertical, Share, Smartphone, SquarePlus, X } from 'lucide-react';
import {
  canPromptInstall,
  isInstalledHere,
  isIos,
  isIosSafari,
  isPhoneOrTablet,
  onInstallChange,
  promptInstall,
} from './pwaInstall';

/** Re-renders when the browser's install offer appears or the app gets installed. */
function useInstallState() {
  const canPrompt = useSyncExternalStore(onInstallChange, canPromptInstall, () => false);
  const installed = useSyncExternalStore(onInstallChange, isInstalledHere, () => false);
  // Phones always get the button (iPhone has no install API, so it shows the steps);
  // computers only when the browser can actually install.
  const show = !installed && (canPrompt || isPhoneOrTablet());
  return { canPrompt, show };
}

function Step({ n, children }) {
  return (
    <p className="flex items-center gap-2.5 text-[13px] text-slate-700">
      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-navy-900 text-[10px] font-bold text-white">
        {n}
      </span>
      <span className="flex flex-wrap items-center gap-1.5">{children}</span>
    </p>
  );
}

/** Bottom sheet: one-tap install where the browser allows it, otherwise the steps. */
function InstallSheet({ onClose }) {
  const { canPrompt } = useInstallState();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const install = async () => {
    setBusy(true);
    try {
      await promptInstall();
    } finally {
      setBusy(false);
      onClose();
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/50 p-3 backdrop-blur-sm motion-safe:animate-fade-in sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Install the Rent Manager app"
        onClick={(e) => e.stopPropagation()}
        className="mb-[env(safe-area-inset-bottom)] w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl motion-safe:animate-sheet-up"
      >
        <div className="flex items-start gap-3">
          <img src="/pwa/icon-192.png" alt="" className="size-12 shrink-0 rounded-xl shadow-sm" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-900">Install Rent Manager</p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              Opens from your home screen in one tap, full screen, like any other app.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-m-1 shrink-0 rounded-md p-1 text-slate-400 hover:text-slate-600"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {canPrompt ? (
          <button
            type="button"
            onClick={install}
            disabled={busy}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-2.5 text-sm font-bold text-white transition hover:bg-navy-800 disabled:opacity-70"
          >
            <Download size={16} aria-hidden="true" /> Install
          </button>
        ) : (
          <div className="mt-4 space-y-2.5 rounded-xl border border-slate-100 bg-slate-50 p-3">
            {isIos() ? (
              isIosSafari() ? (
                <>
                  <Step n={1}>
                    Tap <Share size={16} className="text-sky-600" aria-label="Share" /> <b>Share</b> in
                    the browser bar
                  </Step>
                  <Step n={2}>
                    Choose <SquarePlus size={16} aria-hidden="true" /> <b>Add to Home Screen</b>
                  </Step>
                </>
              ) : (
                <p className="text-[13px] leading-relaxed text-slate-700">
                  Open this page in <b>Safari</b>, then tap <b>Share</b> → <b>Add to Home Screen</b>.
                </p>
              )
            ) : (
              <>
                <Step n={1}>
                  Tap the <EllipsisVertical size={16} aria-label="menu" /> <b>menu</b> in the browser
                </Step>
                <Step n={2}>
                  Choose <b>Install app</b> (or <b>Add to Home screen</b>)
                </Step>
              </>
            )}
            {!window.isSecureContext && (
              <p className="pt-1 text-[11px] leading-relaxed text-amber-700">
                This address isn&apos;t secure (https), so the browser may only add a shortcut. Use
                the https link for the full app.
              </p>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Small "Install app" button. Hidden when Rent Manager is already running as
 * the app or the app is installed on this device.
 *
 * - `login`: a quiet pill under the sign-in form.
 * - `sidebar`: a row in the sidebar footer (large screens).
 * - `menu`: a row in the phone Menu sheet.
 */
export function InstallAppButton({ variant, collapsed = false, onOpen }) {
  const { canPrompt, show } = useInstallState();
  const [sheetOpen, setSheetOpen] = useState(false);

  if (!show) return null;

  const open = async () => {
    onOpen?.();
    // Where the browser offers it, go straight to its install dialog.
    if (canPrompt) {
      await promptInstall();
      return;
    }
    setSheetOpen(true);
  };

  const sheet = sheetOpen && <InstallSheet onClose={() => setSheetOpen(false)} />;

  if (variant === 'login') {
    return (
      <>
        <button
          type="button"
          onClick={open}
          className="mx-auto mt-3 flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          <Smartphone className="size-3.5 text-navy-900" aria-hidden="true" />
          Install the Rent Manager app
        </button>
        {sheet}
      </>
    );
  }

  if (variant === 'menu') {
    return (
      <>
        <button
          type="button"
          onClick={open}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-navy-900/30 py-3 font-bold text-navy-900 transition hover:bg-navy-900/5"
        >
          <Smartphone size={18} aria-hidden="true" />
          Install app
        </button>
        {sheet}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        title="Install the Rent Manager app"
        className={`mb-2 flex w-full items-center rounded-lg border border-dashed border-navy-900/25 py-2 text-[11.5px] font-bold text-navy-900 transition hover:bg-navy-900/5 ${
          collapsed ? 'justify-center px-2' : 'gap-2 px-3'
        }`}
      >
        <Smartphone className="size-3.5 shrink-0" aria-hidden="true" />
        {collapsed ? <span className="sr-only">Install app</span> : <span className="truncate">Install app</span>}
      </button>
      {sheet}
    </>
  );
}
