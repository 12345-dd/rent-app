import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarDays, Gauge, IndianRupee } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Modal } from '../../../shared/ui/Modal';
import { OptionCards } from '../../../shared/ui/OptionCards';
import { SelectField } from '../../../shared/ui/SelectField';
import { TextField } from '../../../shared/ui/TextField';
import { BALANCE_OPTIONS, DUE_DAY_OPTIONS, NOTICE_OPTIONS } from '../constants';
import { useUpdateTenancy } from '../queries';
import { editTermsDefaults, editTermsSchema, toTermsPayload } from '../schemas';
import { SectionTitle } from './TenantFields';
import { roomHasMeter } from '../../houses';
import { useConfirm } from '../../../shared/ui/confirm/ConfirmContext';

/**
 * Edit a family's rent terms: start date, rent, due day, notice period,
 * starting meter reading and (existing families) old dues.
 */
export function EditTermsDialog({ open, onClose, tenancy }) {
  return (
    <Modal open={open} onClose={onClose} title="Edit rent terms">
      {/* Rendered only while open, so the form starts from the saved values every time. */}
      <EditTermsForm tenancy={tenancy} onClose={onClose} />
    </Modal>
  );
}

function EditTermsForm({ tenancy, onClose }) {
  const isExisting = tenancy.isExisting;
  const hasSubmeter = roomHasMeter(tenancy.house, tenancy.room);
  const update = useUpdateTenancy(tenancy._id);
  const confirm = useConfirm();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(editTermsSchema({ isExisting, hasSubmeter })),
    defaultValues: editTermsDefaults(tenancy),
  });
  const balanceKind = useWatch({ control, name: 'balanceKind' });

  const onSubmit = async (data) => {
    const sure = await confirm({
      title: 'Save the new terms?',
      message: `Rent and terms of ${tenancy.tenant.name} will be saved. Bills already made stay as they are.`,
      confirmLabel: 'Yes, save',
    });
    if (sure) update.mutate(toTermsPayload(data, { isExisting, hasSubmeter }), { onSuccess: onClose });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      <ErrorBox error={update.error} />

      <div>
        <SectionTitle
          title={isExisting ? 'App start date' : 'Move-in date'}
          hint={
            isExisting
              ? 'Best set to their usual rent day: rent months run from this day. Older dues go in “Old dues” below.'
              : 'Rent months run from this day: moved in on 6 Nov, they pay on 6 Dec for 6 Nov – 5 Dec.'
          }
        />
        <TextField
          label={isExisting ? 'App start date' : 'Move-in date'}
          type="date"
          icon={CalendarDays}
          className="sm:max-w-xs"
          hint="Can be changed only while the family has no bills."
          error={errors.startDate?.message}
          {...register('startDate')}
        />
      </div>

      <div>
        <SectionTitle title="Rent" hint="Changes apply to bills made from now on. Bills already made stay as they are." />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Monthly rent"
            icon={IndianRupee}
            inputMode="decimal"
            className="sm:col-span-2 sm:max-w-xs"
            error={errors.rent?.message}
            {...register('rent')}
          />
          <SelectField
            control={control}
            name="dueDay"
            label="Rent due on"
            options={DUE_DAY_OPTIONS}
            error={errors.dueDay?.message}
          />
          <SelectField
            label="Notice period"
            options={NOTICE_OPTIONS}
            error={errors.noticePeriodDays?.message}
            control={control}
            name="noticePeriodDays"
          />
        </div>
      </div>

      {hasSubmeter && (
        <div>
          <SectionTitle title="Meter reading" hint="The reading on the start date. Can be changed only while there are no bills." />
          <TextField
            label="Starting meter reading"
            icon={Gauge}
            inputMode="numeric"
            className="sm:max-w-xs"
            error={errors.startMeterReading?.message}
            {...register('startMeterReading')}
          />
        </div>
      )}

      {isExisting && (
        <div>
          <SectionTitle
            title="Old dues"
            hint="What they still owed (or had paid ahead) on the app start date, from before the app."
          />
          <div className="space-y-4">
            <OptionCards legend="Balance" options={BALANCE_OPTIONS} {...register('balanceKind')} />
            {balanceKind !== 'none' && (
              <TextField
                label={balanceKind === 'owe' ? 'Amount they owe' : 'Amount paid in advance'}
                icon={IndianRupee}
                inputMode="decimal"
                className="sm:max-w-xs"
                error={errors.balanceAmount?.message}
                {...register('balanceAmount')}
              />
            )}
          </div>
        </div>
      )}

      <div className="flex gap-3 border-t border-slate-100 pt-4">
        <Button variant="secondary" onClick={onClose} disabled={update.isPending}>
          Cancel
        </Button>
        <Button type="submit" className="flex-1" loading={update.isPending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
