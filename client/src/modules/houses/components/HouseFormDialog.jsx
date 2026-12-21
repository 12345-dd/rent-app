import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Gauge, IndianRupee, MapPin, ShieldCheck } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Modal } from '../../../shared/ui/Modal';
import { TextField } from '../../../shared/ui/TextField';
import { paiseToInput } from '../../../shared/utils/money';
import { ELECTRICITY_OPTIONS, PROPERTY_LABEL, PROPERTY_OPTIONS } from '../constants';
import { useSaveHouse } from '../queries';
import { houseFormSchema, toHousePayload } from '../schemas';
import { OptionCards } from '../../../shared/ui/OptionCards';
import { useConfirm } from '../../../shared/ui/confirm/ConfirmContext';

// A flat is one unit, so splitting a main bill between rooms doesn't apply.
const FLAT_ELECTRICITY = ELECTRICITY_OPTIONS.filter((o) => o.value !== 'shared').map((o) =>
  o.value === 'submeter' ? { ...o, description: 'The flat has its own meter' } : o,
);

/** Add a row house or flat (no `house`), or edit one. */
export function HouseFormDialog({ open, onClose, house, onSaved }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={house ? `Edit ${PROPERTY_LABEL[house.type].toLowerCase()}` : 'Add a house or flat'}
    >
      {/* Rendered only while open, so the form starts fresh every time. */}
      <HouseForm house={house} onClose={onClose} onSaved={onSaved} />
    </Modal>
  );
}

function HouseForm({ house, onClose, onSaved }) {
  const isNew = !house;
  const save = useSaveHouse(house?._id);
  const confirm = useConfirm();
  const {
    register,
    handleSubmit,
    control,
    getValues,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(houseFormSchema(isNew)),
    defaultValues: {
      type: house?.type ?? 'rowHouse',
      name: house?.name ?? '',
      address: house?.address ?? '',
      electricityType: house?.electricityType ?? 'submeter',
      ratePerUnit: house?.ratePerUnit ? paiseToInput(house.ratePerUnit) : '',
      flatRent: '',
      flatDeposit: '',
      flatMeter: '',
    },
  });

  const [type, electricityType] = useWatch({ control, name: ['type', 'electricityType'] });
  const isFlat = type === 'flat';
  const isSubmeter = electricityType === 'submeter';

  const onSubmit = async (data) => {
    const sure = await confirm({
      title: isNew ? 'Add this house?' : 'Save the changes?',
      message: isNew
        ? `${data.name.trim()} will be added${isFlat ? ' as a flat' : ''}.`
        : `The changes to ${data.name.trim()} will be saved.`,
      confirmLabel: isNew ? 'Yes, add house' : 'Yes, save',
    });
    if (!sure) return;
    save.mutate(toHousePayload(data, isNew), {
      onSuccess: (saved) => {
        onSaved?.(saved);
        onClose();
      },
    });
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <ErrorBox error={save.error} />

      {/* The type is chosen once: a row house with rooms can't become a flat. */}
      {isNew && (
        <OptionCards
          legend="What are you adding?"
          options={PROPERTY_OPTIONS}
          columns={2}
          {...register('type', {
            onChange: (e) => {
              if (e.target.value === 'flat' && getValues('electricityType') === 'shared') {
                setValue('electricityType', 'submeter');
              }
            },
          })}
        />
      )}

      <TextField
        label={isFlat ? 'Flat name' : 'House name'}
        placeholder={isFlat ? 'e.g. A-204 Shanti Apartments' : 'e.g. 408 Vrundavan Society'}
        icon={Building2}
        autoFocus={!isNew}
        error={errors.name?.message}
        {...register('name')}
      />
      <TextField
        label="Address (optional)"
        placeholder="Street, area, city"
        icon={MapPin}
        error={errors.address?.message}
        {...register('address')}
      />

      <OptionCards
        legend="Electricity"
        options={isFlat ? FLAT_ELECTRICITY : ELECTRICITY_OPTIONS}
        columns={isFlat ? 2 : 3}
        {...register('electricityType')}
      />

      {electricityType !== 'none' && (
        <TextField
          label="Rate per unit"
          placeholder="e.g. 8.50"
          icon={IndianRupee}
          inputMode="decimal"
          hint={
            electricityType === 'shared'
              ? "Price of 1 unit (kWh) on the main meter: (reading now − last reading) × this rate, split between the main-meter rooms. Own-meter rooms have their own rate."
              : 'Price of 1 unit (kWh) charged to tenants'
          }
          error={errors.ratePerUnit?.message}
          {...register('ratePerUnit')}
        />
      )}

      {/* A new flat's rent etc. are asked here, so it's ready in one step. */}
      {isNew && isFlat && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-bold text-navy-900">Flat rent</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Monthly rent"
              placeholder="e.g. 12000"
              icon={IndianRupee}
              inputMode="decimal"
              error={errors.flatRent?.message}
              {...register('flatRent')}
            />
            <TextField
              label="Deposit (optional)"
              placeholder="e.g. 24000"
              icon={ShieldCheck}
              inputMode="decimal"
              error={errors.flatDeposit?.message}
              {...register('flatDeposit')}
            />
          </div>
          {isSubmeter && (
            <TextField
              label="Meter number (optional)"
              placeholder="Number printed on the flat's meter"
              icon={Gauge}
              error={errors.flatMeter?.message}
              {...register('flatMeter')}
            />
          )}
        </div>
      )}

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={save.isPending}>
          {isNew ? `Add ${isFlat ? 'flat' : 'row house'}` : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
