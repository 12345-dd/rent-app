import { X } from 'lucide-react';
import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';

/**
 * Dialog that is a bottom sheet on phones (easy to reach with a thumb) and a
 * centred box on larger screens. Closes on Escape, on the ✕ and on a click
 * outside.
 *
 *   <Modal open={open} onClose={close} title="Add house">…form…</Modal>
 */
export function Modal({ open, onClose, title, description, children }) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  // A portal renders the dialog at the end of <body>, so it sits above the
  // layout instead of being clipped by a parent's overflow.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/50 backdrop-blur-[1px] motion-safe:animate-fade-in"
      />

      <div className="relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl max-sm:motion-safe:animate-sheet-up sm:max-w-lg sm:rounded-2xl sm:p-7 sm:motion-safe:animate-pop-in">
        <div aria-hidden="true" className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-xl font-extrabold text-navy-900">
              {title}
            </h2>
            {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mt-1 -mr-2 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {children}
      </div>
    </div>,
    document.body,
  );
}
