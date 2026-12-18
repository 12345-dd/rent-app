import { ChevronDown } from 'lucide-react';
import { useId } from 'react';

/**
 * Label + native <select> + error, styled like TextField.
 * A native select is used on purpose: on phones it opens the system picker,
 * which is big and familiar.
 *
 *   <SelectField label="Floor" options={[{ value: 0, label: 'Ground floor' }]} {...register('floor')} />
 */
export function SelectField({ label, error, hint, icon: Icon, options, className = '', ...selectProps }) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            size={20}
            strokeWidth={1.8}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-400"
          />
        )}
        <select
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={message ? messageId : undefined}
          className={[
            'block min-h-14 w-full appearance-none rounded-lg border bg-white pr-12 text-[0.95rem] text-slate-900 transition',
            'focus:outline-none focus:ring-4',
            Icon ? 'pl-12' : 'pl-4',
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
              : 'border-slate-300 hover:border-slate-400 focus:border-brand-600 focus:ring-brand-100',
          ].join(' ')}
          {...selectProps}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={20}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-slate-400"
        />
      </div>
      {message && (
        <p id={messageId} className={`mt-1.5 text-sm ${error ? 'text-red-600' : 'text-slate-500'}`}>
          {message}
        </p>
      )}
    </div>
  );
}
