import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarDays, HandCoins, IndianRupee, NotebookPen, UsersRound } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useAuth, usePeople } from '../../auth';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Modal } from '../../../shared/ui/Modal';
import { OptionCards } from '../../../shared/ui/OptionCards';
import { SelectField } from '../../../shared/ui/SelectField';
import { TextField } from '../../../shared/ui/TextField';
import { useConfirm } from '../../../shared/ui/confirm/ConfirmContext';
import { formatDay, todayISO } from '../../../shared/utils/date';
import { formatRupees, paiseToInput } from '../../../shared/utils/money';
import { MODE_OPTIONS } from '../constants';
import { useRecordPayment } from '../queries';
import { paymentDefaults, paymentFormSchema } from '../schemas';

/**
 * Record money a family paid.
 *  - From a family's page: pass `tenancyId` (and `owes` to fill in the amount).
 *  - From the Payments page: pass `families` (rows of the rent status list)
 *    and a family is chosen in the form.
 */
export function RecordPaymentDialog({ open, onClose, tenancyId, owes = 0, familyName, families }) {
  return (
    <Modal open={open} onClose={onClose} title="Record a payment" description={familyName}>
      {/* Rendered only while open, so the form starts fresh every time. */}
      <PaymentForm tenancyId={tenancyId} owes={owes} familyName={familyName} families={families} onClose={onClose} />
    </Modal>
  );
}

const familyLabel = (row) =>
  `${row.room.name} · ${row.tenant.name} (${row.house.name})${row.balance > 0 ? ` · owes ${formatRupees(row.balance)}` : ''}`;

function PaymentForm({ tenancyId, owes, familyName, families, onClose }) {
  const record = useRecordPayment();
  const { user } = useAuth();
  const people = usePeople();
  const confirm = useConfirm();
  const {
    register,
    handleSubmit,
    setValue,
    getFieldState,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: paymentDefaults({ tenancyId, owes, receivedByName: user?.name ?? '' }),
  });

  // Choosing a family fills in what they owe, unless an amount was typed already.
  const onFamilyChange = (tenancy) => {
    const row = families?.find((f) => f.tenancy === tenancy);
    if (row && !getFieldState('amount').isDirty) setValue('amount', row.balance > 0 ? paiseToInput(row.balance) : '');
  };

  const onSubmit = async (data) => {
    const family = familyName ?? families?.find((row) => row.tenancy === data.tenancy)?.tenant.name;
    const sure = await confirm({
      title: 'Save this payment?',
      message: `${formatRupees(data.amount)} from ${family ?? 'this family'}, paid in ${data.mode === 'upi' ? 'UPI' : 'cash'} on ${formatDay(data.paidOn)}, received by ${data.receivedByName}.`,
      confirmLabel: 'Yes, save',
    });
    if (sure) record.mutate(data, { onSuccess: onClose });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <ErrorBox error={record.error} />

      {families && (
        <SelectField
          label="Family"
          icon={UsersRound}
          options={[
            { value: '', label: 'Choose the family' },
            ...families.map((row) => ({ value: row.tenancy, label: familyLabel(row) })),
          ]}
          error={errors.tenancy?.message}
          control={control}
          name="tenancy"
          onChange={onFamilyChange}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Amount paid"
          icon={IndianRupee}
          inputMode="decimal"
          placeholder="e.g. 3500"
          error={errors.amount?.message}
          {...register('amount')}
        />
        <TextField
          label="Paid on"
          type="date"
          icon={CalendarDays}
          max={todayISO()}
          error={errors.paidOn?.message}
          {...register('paidOn')}
        />
      </div>

      <OptionCards legend="Paid by" options={MODE_OPTIONS} columns={2} error={errors.mode?.message} {...register('mode')} />

      <SelectField
        control={control}
        name="receivedByName"
        label="Received by"
        icon={HandCoins}
        options={[
          { value: '', label: 'Who took the money' },
          ...(people.data ?? []).map((person) => ({ value: person.name, label: person.name })),
        ]}
        error={errors.receivedByName?.message}
      />

      <TextField
        label="Note (optional)"
        icon={NotebookPen}
        placeholder="e.g. UPI ref 4821, or paid by his son"
        error={errors.note?.message}
        {...register('note')}
      />

      <div className="flex gap-3 border-t border-slate-100 pt-4">
        <Button variant="secondary" onClick={onClose} disabled={record.isPending}>
          Cancel
        </Button>
        <Button type="submit" variant="accent" className="flex-1" loading={record.isPending}>
          Save payment
        </Button>
      </div>
    </form>
  );
}
