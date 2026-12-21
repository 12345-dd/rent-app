import { zodResolver } from '@hookform/resolvers/zod';
import { DoorOpen, Gauge, IndianRupee, Layers, PlugZap, ShieldCheck } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Modal } from '../../../shared/ui/Modal';
import { OptionCards } from '../../../shared/ui/OptionCards';
import { SelectField } from '../../../shared/ui/SelectField';
import { TextField } from '../../../shared/ui/TextField';
import { paiseToInput } from '../../../shared/utils/money';
import { FLOOR_OPTIONS } from '../constants';
import { useSaveRoom } from '../queries';
import { roomFormSchema } from '../schemas';
import { useConfirm } from '../../../shared/ui/confirm/ConfirmContext';

// Shared-meter houses: is this room on the main meter, or does it have its own?
const METER_OPTIONS = [
  { value: 'main', label: 'Main meter', description: 'Shares the main bill with the other rooms', icon: Gauge },
  { value: 'own', label: 'Own meter', description: 'Units from its meter reading × its own rate per unit', icon: PlugZap },
];

/** Add a room to `house` (no `room`) or edit one. */
export function RoomFormDialog({ open, onClose, house, room, suggestedName, suggestedFloor = 0 }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={house.type === 'flat' ? 'Edit flat' : room ? `Edit ${room.name}` : 'Add a room'}
      description={house.name}
    >
      <RoomForm
        house={house}
        room={room}
        suggestedName={suggestedName}
        suggestedFloor={suggestedFloor}
        onClose={onClose}
      />
    </Modal>
  );
}

function RoomForm({ house, room, suggestedName, suggestedFloor, onClose }) {
  const save = useSaveRoom(room?._id);
  const confirm = useConfirm();
  // A flat's single unit keeps its name and floor; only rent, deposit and meter change.
  const isFlat = house.type === 'flat';
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(roomFormSchema),
    defaultValues: {
      name: room?.name ?? suggestedName ?? '',
      floor: room?.floor ?? suggestedFloor,
      defaultRent: room ? paiseToInput(room.defaultRent) : '',
      defaultDeposit: room?.defaultDeposit ? paiseToInput(room.defaultDeposit) : '',
      meterNumber: room?.meterNumber ?? '',
      ownMeter: room?.ownMeter ? 'own' : 'main',
      ratePerUnit: room?.ratePerUnit ? paiseToInput(room.ratePerUnit) : '',
    },
  });
  const ownMeter = useWatch({ control, name: 'ownMeter' }) === 'own';

  const onSubmit = async (data) => {
    const sure = await confirm({
      title: room ? 'Save the changes?' : 'Add this room?',
      message: room
        ? `The changes to ${data.name} in ${house.name} will be saved.`
        : `${data.name} will be added to ${house.name}.`,
      confirmLabel: room ? 'Yes, save' : 'Yes, add room',
    });
    if (sure) save.mutate(room ? data : { ...data, house: house._id }, { onSuccess: onClose });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <ErrorBox error={save.error} />

      <div className={isFlat ? 'hidden' : 'grid gap-4 sm:grid-cols-2'}>
        <TextField
          label="Room name"
          placeholder="e.g. Room 1"
          icon={DoorOpen}
          autoFocus={!isFlat}
          error={errors.name?.message}
          {...register('name')}
        />
        <SelectField
          control={control}
          name="floor"
          valueAsNumber
          label="Floor"
          icon={Layers}
          options={FLOOR_OPTIONS}
          error={errors.floor?.message}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Monthly rent"
          placeholder="e.g. 6500"
          icon={IndianRupee}
          inputMode="decimal"
          error={errors.defaultRent?.message}
          {...register('defaultRent')}
        />
        <TextField
          label="Deposit (optional)"
          placeholder="e.g. 13000"
          icon={ShieldCheck}
          inputMode="decimal"
          error={errors.defaultDeposit?.message}
          {...register('defaultDeposit')}
        />
      </div>
      <p className="-mt-2 text-xs text-slate-500">
        These are the usual amounts; you can change them for each tenant at move-in.
      </p>

      {house.electricityType === 'submeter' && (
        <TextField
          label="Meter number (optional)"
          placeholder={isFlat ? "Number printed on the flat's meter" : "Number printed on the room's meter"}
          icon={Gauge}
          error={errors.meterNumber?.message}
          {...register('meterNumber')}
        />
      )}

      {house.electricityType === 'shared' && !isFlat && (
        <OptionCards
          legend="Electricity"
          options={METER_OPTIONS}
          columns={2}
          error={errors.ownMeter?.message}
          {...register('ownMeter')}
        />
      )}

      {house.electricityType === 'shared' && !isFlat && ownMeter && (
        <TextField
          label="Rate per unit (this room's meter)"
          placeholder="e.g. 10"
          icon={IndianRupee}
          inputMode="decimal"
          hint="Bill = (reading now − last reading) × this rate"
          error={errors.ratePerUnit?.message}
          {...register('ratePerUnit')}
        />
      )}

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={save.isPending}>
          {room ? 'Save changes' : 'Add room'}
        </Button>
      </div>
    </form>
  );
}
