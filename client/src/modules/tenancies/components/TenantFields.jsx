import { Briefcase, MapPin, Phone, Plus, Trash2, UserRound, UsersRound } from 'lucide-react';
import { useFieldArray } from 'react-hook-form';
import { SelectField } from '../../../shared/ui/SelectField';
import { TextField } from '../../../shared/ui/TextField';
import { ID_PROOF_OPTIONS, RELATION_SUGGESTIONS } from '../constants';
import { IdPhotoInput } from './IdPhotoInput';

/**
 * The family's details, as form sections that work with React Hook Form.
 * Used by the move-in steps and by the "Edit details" dialog, so both ask the
 * same questions in the same way.
 */

export function SectionTitle({ title, hint }) {
  return (
    <div className="mb-3">
      <h3 className="text-base font-extrabold text-navy-900">{title}</h3>
      {hint && <p className="text-sm text-slate-500">{hint}</p>}
    </div>
  );
}

export function HeadOfFamilyFields({ register, errors }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField
        label="Full name"
        icon={UserRound}
        autoComplete="off"
        placeholder="e.g. Ramesh Patil"
        error={errors.name?.message}
        {...register('name')}
      />
      <TextField
        label="Mobile number"
        icon={Phone}
        type="tel"
        inputMode="tel"
        autoComplete="off"
        placeholder="e.g. 98765 43210"
        error={errors.phone?.message}
        {...register('phone')}
      />
      <TextField
        label="Occupation (optional)"
        icon={Briefcase}
        placeholder="e.g. Diamond worker"
        error={errors.occupation?.message}
        {...register('occupation')}
      />
      <TextField
        label="Native place (optional)"
        icon={MapPin}
        placeholder="Village, district, state"
        error={errors.nativeAddress?.message}
        {...register('nativeAddress')}
      />
    </div>
  );
}

export function EmergencyContactFields({ register, errors }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField
        label="Name (optional)"
        icon={UserRound}
        placeholder="A relative or friend"
        error={errors.emergencyName?.message}
        {...register('emergencyName')}
      />
      <TextField
        label="Mobile number (optional)"
        icon={Phone}
        type="tel"
        inputMode="tel"
        placeholder="e.g. 98765 43210"
        error={errors.emergencyPhone?.message}
        {...register('emergencyPhone')}
      />
    </div>
  );
}

/** Family members other than the head: add and remove rows. */
export function MembersField({ control, register, errors }) {
  const { fields, append, remove } = useFieldArray({ control, name: 'members' });

  return (
    <div className="space-y-3">
      {fields.length === 0 && (
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500 ring-1 ring-slate-200">
          <UsersRound size={20} className="shrink-0 text-slate-400" aria-hidden="true" />
          No one added yet. Add the people who live with the head of the family.
        </div>
      )}

      {fields.map((field, index) => {
        const memberErrors = errors.members?.[index] ?? {};
        return (
          <div key={field.id} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 sm:p-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-bold text-slate-600">Person {index + 2}</p>
              <button
                type="button"
                onClick={() => remove(index)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-bold text-red-600 hover:bg-red-50"
              >
                <Trash2 size={16} aria-hidden="true" />
                Remove
              </button>
            </div>
            <div className="grid grid-cols-[1fr_6rem] gap-3 sm:grid-cols-[1fr_6rem_11rem]">
              <TextField
                label="Name"
                className="col-span-2 sm:col-span-1"
                error={memberErrors.name?.message}
                {...register(`members.${index}.name`)}
              />
              <TextField
                label="Relation"
                list="relation-suggestions"
                placeholder="e.g. Wife"
                className="sm:order-last"
                error={memberErrors.relation?.message}
                {...register(`members.${index}.relation`)}
              />
              <TextField
                label="Age"
                inputMode="numeric"
                error={memberErrors.age?.message}
                {...register(`members.${index}.age`)}
              />
            </div>
          </div>
        );
      })}

      <datalist id="relation-suggestions">
        {RELATION_SUGGESTIONS.map((relation) => (
          <option key={relation} value={relation} />
        ))}
      </datalist>

      <button
        type="button"
        onClick={() => append({ name: '', age: '', relation: '' })}
        disabled={fields.length >= 15}
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 text-base font-bold text-slate-600 transition hover:border-navy-900 hover:text-navy-900 disabled:opacity-50"
      >
        <Plus size={20} aria-hidden="true" />
        Add family member
      </button>
      {errors.members?.message && <p className="text-sm text-red-600">{errors.members.message}</p>}
    </div>
  );
}

/**
 * ID type, last 4 characters, and the photo. Only the last 4 are typed: the
 * full Aadhaar number is never stored.
 */
export function IdProofFields({ register, control, errors, photo, onPhotoChange, existingFile, required }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label={required ? 'ID proof type' : 'ID proof type (optional)'}
          options={[{ value: '', label: 'Choose…' }, ...ID_PROOF_OPTIONS]}
          error={errors.idType?.message}
          control={control}
          name="idType"
        />
        <TextField
          label="Last 4 digits / characters"
          placeholder="e.g. 4821"
          maxLength={4}
          autoComplete="off"
          className="[&_input]:font-mono [&_input]:tracking-[0.3em] [&_input]:uppercase"
          hint="Never the full number"
          error={errors.idLast4?.message}
          {...register('idLast4')}
        />
      </div>
      <IdPhotoInput value={photo} onChange={onPhotoChange} existingFile={existingFile} />
    </div>
  );
}
