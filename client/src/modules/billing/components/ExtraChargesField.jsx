import { IndianRupee, Plus, Trash2 } from 'lucide-react';
import { useFieldArray } from 'react-hook-form';
import { TextField } from '../../../shared/ui/TextField';

/**
 * A list of extra charges (cleaning, a repair…) under `name`, e.g. "extras"
 * for every bill, or "rows.2.extras" for one room's bill.
 */
export function ExtraChargesField({
  control,
  register,
  errors,
  name,
  addLabel = 'Add a charge',
  max,
  itemLabel = 'Charge for',
  placeholder = 'e.g. Cleaning, Repair',
  itemName = 'charge',
}) {
  const { fields, append, remove } = useFieldArray({ control, name });
  const listErrors = name.split('.').reduce((obj, key) => obj?.[key], errors);

  return (
    <div className="space-y-3">
      {fields.map((field, index) => {
        const e = listErrors?.[index] ?? {};
        return (
          <div
            key={field.id}
            className="grid grid-cols-[1fr_8rem_auto] items-start gap-2 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 sm:grid-cols-[1fr_10rem_auto]"
          >
            <TextField
              label={itemLabel}
              placeholder={placeholder}
              error={e.label?.message}
              {...register(`${name}.${index}.label`)}
            />
            <TextField
              label="Amount"
              icon={IndianRupee}
              inputMode="decimal"
              error={e.amount?.message}
              {...register(`${name}.${index}.amount`)}
            />
            <button
              type="button"
              onClick={() => remove(index)}
              aria-label={`Remove this ${itemName}`}
              className="mt-7 inline-flex min-h-14 items-center justify-center rounded-lg px-3 text-red-600 hover:bg-red-50"
            >
              <Trash2 size={18} aria-hidden="true" />
            </button>
          </div>
        );
      })}

      <button
        type="button"
        onClick={() => append({ label: '', amount: '' })}
        disabled={max !== undefined && fields.length >= max}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-dashed border-slate-300 px-4 text-sm font-bold text-slate-600 transition hover:border-navy-900 hover:text-navy-900 disabled:opacity-50"
      >
        <Plus size={16} aria-hidden="true" />
        {addLabel}
      </button>
    </div>
  );
}
