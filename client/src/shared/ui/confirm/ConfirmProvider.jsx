import { CircleHelp, TriangleAlert } from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../Button';
import { ConfirmContext } from './ConfirmContext';

/**
 * Provides `useConfirm()`: an "Are you sure?" popup before anything is saved,
 * deleted or the user logs out.
 *
 *   const confirm = useConfirm();
 *   if (!(await confirm({ title: 'Save this house?', message: '…', confirmLabel: 'Yes, save' }))) return;
 */
export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        setRequest({ ...options, resolve });
      }),
    [],
  );

  const answer = useCallback(
    (yes) => {
      request?.resolve(yes);
      setRequest(null);
    },
    [request],
  );

  const value = useMemo(() => confirm, [confirm]);

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      {request && <ConfirmDialog request={request} onAnswer={answer} />}
    </ConfirmContext.Provider>
  );
}

function ConfirmDialog({ request, onAnswer }) {
  const { title = 'Are you sure?', message, confirmLabel = 'Yes, go ahead', cancelLabel = 'Cancel', tone = 'primary' } = request;
  const titleId = useId();
  const messageId = useId();
  const confirmRef = useRef(null);
  const danger = tone === 'danger';

  useEffect(() => {
    confirmRef.current?.focus();
    // Capture phase on window: runs before the form dialog underneath, so
    // Escape closes only this popup, not the form behind it.
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onAnswer(false);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onAnswer]);

  const Icon = danger ? TriangleAlert : CircleHelp;

  return createPortal(
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={message ? messageId : undefined}
      className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6"
    >
      <div
        aria-hidden="true"
        onClick={() => onAnswer(false)}
        className="absolute inset-0 bg-slate-950/55 backdrop-blur-[1px] motion-safe:animate-fade-in"
      />
      <div className="relative w-full rounded-t-3xl bg-white px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl max-sm:motion-safe:animate-sheet-up sm:max-w-md sm:rounded-2xl sm:p-6 sm:motion-safe:animate-pop-in">
        <div className="flex items-start gap-4">
          <span
            className={`grid size-11 shrink-0 place-items-center rounded-xl ${
              danger ? 'bg-red-50 text-red-600' : 'bg-navy-900 text-amber-300'
            }`}
          >
            <Icon size={22} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg font-extrabold text-navy-900">
              {title}
            </h2>
            {message && (
              <div id={messageId} className="mt-1 text-sm leading-relaxed text-slate-600">
                {message}
              </div>
            )}
          </div>
        </div>
        <div className="mt-6 flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => onAnswer(false)}>
            {cancelLabel}
          </Button>
          <Button
            ref={confirmRef}
            variant={danger ? 'danger' : 'primary'}
            className="flex-1"
            onClick={() => onAnswer(true)}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
