import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, IndianRupee, MapPin } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Modal } from '../../../shared/ui/Modal';
import { TextField } from '../../../shared/ui/TextField';
import { paiseToInput } from '../../../shared/utils/money';
import { useSaveHouse } from '../queries';
import { houseFormSchema } from '../schemas';
import { ElectricityTypeField } from './ElectricityTypeField';

/** Add a house (no `house`) or edit one. */
export function HouseFormDialog({ open, onClose, house, onSaved }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={house ? 'Edit house' : 'Add a house'}
      description={house ? undefined : 'You can add its rooms next.'}
    >
      {/* Rendered only while open, so the form starts fresh every time. */}
      <HouseForm house={house} onClose={onClose} onSaved={onSaved} />
    </Modal>
  );
}

function HouseForm({ house, onClose, onSaved }) {
  const save = useSaveHouse(house?._id);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(houseFormSchema),
    defaultValues: {
      name: house?.name ?? '',
      address: house?.address ?? '',
      electricityType: house?.electricityType ?? 'submeter',
      ratePerUnit: house?.ratePerUnit ? paiseToInput(house.ratePerUnit) : '',
    },
  });

  // Show the rate field only for submeter houses.
  const isSubmeter = useWatch({ control, name: 'electricityType' }) === 'submeter';

  const onSubmit = (data) =>
    save.mutate(data, {
      onSuccess: (saved) => {
        onSaved?.(saved);
        onClose();
      },
    });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <ErrorBox error={save.error} />

      <TextField
        label="House name"
        placeholder="e.g. Green Villa"
        icon={Building2}
        autoFocus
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

      <ElectricityTypeField register={register} />

      {isSubmeter && (
        <TextField
          label="Rate per unit"
          placeholder="e.g. 9.50"
          icon={IndianRupee}
          inputMode="decimal"
          hint="Price of 1 unit (kWh) charged to tenants"
          error={errors.ratePerUnit?.message}
          {...register('ratePerUnit')}
        />
      )}

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={save.isPending}>
          {house ? 'Save changes' : 'Add house'}
        </Button>
      </div>
    </form>
  );
}
