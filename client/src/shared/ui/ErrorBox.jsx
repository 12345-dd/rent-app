import { CircleAlert } from 'lucide-react';

/** Red message box for a failed request; shows `error.message`. */
export function ErrorBox({ error, action, className = '' }) {
  if (!error) return null;
  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm font-semibold text-rose-700 ${className}`}
    >
      <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span className="flex-1">{error.message}</span>
      {action}
    </div>
  );
}
