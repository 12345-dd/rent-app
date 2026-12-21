import { useId } from 'react';

/**
 * Label + input + error message, wired for accessibility.
 * Works directly with React Hook Form: <TextField {...register('name')} />
 * (In React 19 `ref` is a normal prop, so register()'s ref passes straight through.)
 *
 * Optional:
 *  - icon:      a lucide icon component shown inside the input, on the left
 *  - endSlot:   an element shown inside the input, on the right (e.g. a show/hide button)
 *  - hideLabel: keep the label for screen readers but don't show it
 *               (use with a clear placeholder, like on the login form)
 */
export function TextField({
  label,
  error,
  hint,
  icon: Icon,
  endSlot,
  hideLabel = false,
  className = '',
  ...inputProps
}) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div className={className}>
      <label
        htmlFor={id}
        className={hideLabel ? 'sr-only' : 'mb-1.5 block text-sm font-semibold text-slate-700'}
      >
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            size={20}
            strokeWidth={1.8}
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 ${
              error ? 'text-red-500' : 'text-slate-400'
            }`}
          />
        )}
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={message ? messageId : undefined}
          className={[
            'block min-h-14 w-full rounded-lg border bg-white text-[0.95rem] text-slate-900 transition',
            'placeholder:text-slate-400 focus:outline-none focus:ring-4 read-only:bg-slate-100 read-only:text-slate-600',
            Icon ? 'pl-12' : 'pl-4',
            endSlot ? 'pr-14' : 'pr-4',
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
              : 'border-slate-300 hover:border-slate-400 focus:border-brand-600 focus:ring-brand-100',
          ].join(' ')}
          {...inputProps}
        />
        {endSlot && <div className="absolute inset-y-0 right-2 flex items-center">{endSlot}</div>}
      </div>
      {message && (
        <p id={messageId} className={`mt-1.5 text-sm ${error ? 'text-red-600' : 'text-slate-500'}`}>
          {message}
        </p>
      )}
    </div>
  );
}
