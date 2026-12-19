import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarDays, HandCoins, IndianRupee, NotebookPen, UsersRound } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { useAuth, usePeople } from '../../auth';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Modal } from '../../../shared/ui/Modal';
import { OptionCards } from '../../../shared/ui/OptionCards';
import { SelectField } from '../../../shared/ui/SelectField';
import { TextField } from '../../../shared/ui/TextField';
import { todayISO } from '../../../shared/utils/date';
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
      <PaymentForm tenancyId={tenancyId} owes={owes} families={families} onClose={onClose} />
    </Modal>
  );
}

const familyLabel = (row) =>
  `${row.room.name} · ${row.tenant.name} (${row.house.name})${row.balance > 0 ? ` · owes ${formatRupees(row.balance)}` : ''}`;

function PaymentForm({ tenancyId, owes, families, onClose }) {
  const record = useRecordPayment();
  const { user } = useAuth();
  const people = usePeople();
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
  const receivedByName = useWatch({ control, name: 'receivedByName' });

  // Choosing a family fills in what they owe, unless an amount was typed already.
  const familyField = register('tenancy', {
    onChange: (event) => {
      const row = families?.find((f) => f.tenancy === event.target.value);
      if (row && !getFieldState('amount').isDirty) setValue('amount', row.balance > 0 ? paiseToInput(row.balance) : '');
    },
  });

  const onSubmit = (data) => record.mutate(data, { onSuccess: onClose });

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
          {...familyField}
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

      <div>
        <TextField
          label="Received by"
          icon={HandCoins}
          placeholder="Who took the money"
          autoComplete="off"
          error={errors.receivedByName?.message}
          {...register('receivedByName')}
        />
        {people.data?.length > 1 && (
          <div className="mt-2 flex flex-wrap gap-2" aria-label="Pick who received it">
            {people.data.map((person) => {
              const picked = person.name.toLowerCase() === receivedByName?.trim().toLowerCase();
              return (
                <button
                  key={person._id}
                  type="button"
                  aria-pressed={picked}
                  onClick={() => setValue('receivedByName', person.name, { shouldValidate: true })}
                  className={`min-h-9 rounded-full px-3.5 text-sm font-semibold ring-1 transition-colors ${
                    picked
                      ? 'bg-navy-900 text-white ring-navy-900'
                      : 'bg-white text-slate-700 ring-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {person.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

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
