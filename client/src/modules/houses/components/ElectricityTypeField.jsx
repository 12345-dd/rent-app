import { ELECTRICITY_OPTIONS } from '../constants';

/**
 * Three big tappable cards instead of a dropdown: easier on a phone, and each
 * option explains itself. They are real radio inputs, so keyboard and screen
 * readers work as usual.
 */
export function ElectricityTypeField({ register }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-slate-700">Electricity</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {ELECTRICITY_OPTIONS.map(({ value, label, description, icon: Icon }) => (
          <label
            key={value}
            className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-slate-300 has-checked:border-navy-900 has-checked:bg-brand-50 has-checked:ring-1 has-checked:ring-navy-900 has-focus-visible:ring-4 has-focus-visible:ring-brand-100 sm:flex-col sm:items-start sm:gap-2"
          >
            <input type="radio" value={value} className="sr-only" {...register('electricityType')} />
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
    </fieldset>
  );
}
