import { useId } from 'react';

/**
 * A choice shown as big tappable cards instead of a dropdown: easier on a
 * phone, and each option explains itself. They are real radio inputs, so
 * keyboard and screen readers work as usual.
 *
 * With React Hook Form:
 *   <OptionCards legend="Electricity" options={ELECTRICITY_OPTIONS} {...register('electricityType')} />
 * Or controlled, outside a form field:
 *   <OptionCards legend="Tenant" options={KINDS} selected={kind} onSelect={setKind} />
 */
export function OptionCards({ legend, options, columns = 3, selected, onSelect, error, ...radioProps }) {
  const groupName = useId();
  const controlled = onSelect !== undefined;

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-slate-700">{legend}</legend>
      <div className={`grid gap-2 ${columns === 2 ? 'grid-cols-2' : 'sm:grid-cols-3'}`}>
        {options.map(({ value, label, description, icon: Icon }) => (
          <label
            key={value}
            className={`relative flex cursor-pointer gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-slate-300 has-checked:border-navy-900 has-checked:bg-brand-50 has-checked:ring-1 has-checked:ring-navy-900 has-focus-visible:ring-4 has-focus-visible:ring-brand-100 ${
              columns === 2 ? 'flex-col items-start gap-2' : 'items-center sm:flex-col sm:items-start sm:gap-2'
            }`}
          >
            {controlled ? (
              <input
                type="radio"
                name={groupName}
                value={value}
                checked={selected === value}
                onChange={() => onSelect(value)}
                className="sr-only"
              />
            ) : (
              <input type="radio" value={value} className="sr-only" {...radioProps} />
            )}
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-navy-900 text-amber-300">
              <Icon size={18} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-bold text-navy-900">{label}</span>
              <span className="block text-xs leading-snug text-slate-500">{description}</span>
            </span>
          </label>
        ))}
      </div>
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </fieldset>
  );
}
