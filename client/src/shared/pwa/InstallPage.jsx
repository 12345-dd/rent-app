import { useState } from 'react';
import { Link } from 'react-router';
import { Check, Copy, Download, EllipsisVertical, Share, Smartphone, SquarePlus } from 'lucide-react';
import { Step } from './InstallApp';
import { isAndroid, isInAppBrowser, isIos, isIosSafari, isStandalone, promptInstall } from './pwaInstall';
import { useInstallState } from './useInstallState';

/**
 * /install: the link to send the family. Public (no login), one screen:
 * - Android Chrome: a big "Install app" button (the browser's own install box)
 * - iPhone Safari: the two Share → Add to Home Screen steps (Apple has no button)
 * - inside WhatsApp & co.: "open this in Chrome / Safari" + copy link
 * - already installed: "Open the app"
 * - Android: also a "Download the Android app" link to the APK (works in any browser)
 * A website can't install itself without the person's tap: browsers don't allow it.
 */
export function InstallPage() {
  const { canPrompt, installed } = useInstallState();
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/install`;

  const install = async () => {
    if (await promptInstall()) setDone(true);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      window.prompt('Copy this link:', link);
    }
  };

  let body;
  if (isStandalone()) {
    body = <p className="text-center text-sm text-slate-600">You are in the app already.</p>;
  } else if (done || installed) {
    body = (
      <p className="flex items-center justify-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
        <Check size={18} aria-hidden="true" /> Installed. Open <b>Rent Manager</b> from your home screen.
      </p>
    );
  } else if (isInAppBrowser()) {
    body = (
      <div className="space-y-3">
        <p className="text-sm leading-relaxed text-slate-700">
          This opened inside another app, which can&apos;t install apps. Open the link in{' '}
          <b>{isIos() ? 'Safari' : 'Chrome'}</b>: tap <b>⋮</b> or <b>⋯</b> at the top →{' '}
          <b>Open in {isIos() ? 'Safari' : 'Chrome'}</b> (or <b>Open in browser</b>).
        </p>
        <button
          type="button"
          onClick={copy}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 py-3 text-sm font-bold text-slate-700"
        >
          {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
          {copied ? 'Copied: paste it in the browser' : 'Copy the link'}
        </button>
      </div>
    );
  } else if (canPrompt) {
    body = (
      <button
        type="button"
        onClick={install}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-4 text-base font-bold text-white shadow-lg shadow-navy-900/20 transition hover:bg-navy-800"
      >
        <Download size={20} aria-hidden="true" /> Install app
      </button>
    );
  } else if (isIos()) {
    body = isIosSafari() ? (
      <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
        <Step n={1}>
          Tap <Share size={16} className="text-sky-600" aria-label="Share" /> <b>Share</b> at the bottom of Safari
        </Step>
        <Step n={2}>
          Scroll and tap <SquarePlus size={16} aria-hidden="true" /> <b>Add to Home Screen</b>
        </Step>
        <Step n={3}>
          Tap <b>Add</b>
        </Step>
      </div>
    ) : (
      <p className="text-sm leading-relaxed text-slate-700">
        On iPhone, open this link in <b>Safari</b>, then tap <b>Share</b> → <b>Add to Home Screen</b>.
      </p>
    );
  } else {
    // Android/computer before Chrome offers its install box (or another browser).
    body = (
      <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
        <Step n={1}>
          Tap the <EllipsisVertical size={16} aria-label="menu" /> <b>menu</b> at the top right
        </Step>
        <Step n={2}>
          Tap <b>Install app</b> (or <b>Add to Home screen</b>)
        </Step>
        <p className="text-xs leading-relaxed text-slate-500">
          Opened from WhatsApp? First choose <b>Open in Chrome</b> in that menu.
        </p>
      </div>
    );
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-linear-to-br from-navy-800 via-navy-900 to-navy-950 p-4">
      <section className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
        <img src="/pwa/icon-192.png" alt="" className="mx-auto size-20 rounded-2xl shadow-md" />
        <h1 className="mt-4 text-center text-2xl font-black text-navy-900">Rent Manager</h1>
        <p className="mt-1 text-center text-sm text-slate-500">
          Install the family app: it opens from your home screen, full screen, like any other app.
        </p>
        <div className="mt-6">{body}</div>
        {isAndroid() && !isStandalone() && !done && !installed && (
          <a
            href="/rent-manager.apk"
            download
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-navy-900 py-3 text-sm font-bold text-navy-900"
          >
            <Smartphone size={18} aria-hidden="true" /> Download the Android app (APK)
          </a>
        )}
        <p className="mt-6 text-center text-xs text-slate-500">
          Then log in with <b>your name</b> and the <b>family password</b>.
        </p>
        <Link to="/login" className="mt-3 block text-center text-sm font-bold text-brand-700 hover:underline">
          Open in the browser instead
        </Link>
      </section>
    </main>
  );
}
