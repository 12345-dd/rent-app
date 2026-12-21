import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, ArrowLeft, CalendarDays, Calculator, DoorOpen, Gauge, IndianRupee, Plus } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { OptionCards } from '../../../shared/ui/OptionCards';
import { TextField } from '../../../shared/ui/TextField';
import { formatDay, todayISO } from '../../../shared/utils/date';
import { formatRupees } from '../../../shared/utils/money';
import { ExtraChargesField } from '../../billing';
import { roomHasMeter } from '../../houses';
import { RecordPaymentDialog } from '../../payments';
import { PAYMENT_MODE_OPTIONS, useTenancy } from '../../tenancies';
import { SettlementPreview } from '../components/SettlementPreview';
import { useMoveOut, useSettlementPreview } from '../queries';
import { moveOutDefaults, moveOutFormSchema, refundFormSchema, toSettlementPayload } from '../schemas';
import { useConfirm } from '../../../shared/ui/confirm/ConfirmContext';

/**
 * Move-out, in three parts on one screen:
 *  1. the day they left, the final meter reading and any deductions
 *  2. "Check settlement": the server works out the final bills and the refund
 *  3. confirm, with how the refund was given
 * Nothing is saved until step 3.
 */
export function MoveOutPage() {
  const { tenancyId } = useParams();
  const { data: tenancy, isPending, error } = useTenancy(tenancyId);

  if (isPending) return <div className="h-64 animate-pulse rounded-2xl bg-navy-900/10" />;
  if (error) return <ErrorBox error={error} />;
  if (tenancy.status === 'closed') {
    return (
      <section className="space-y-4">
        <BackLink tenancy={tenancy} />
        <p className="rounded-xl bg-white px-4 py-6 text-center text-slate-600 ring-1 ring-slate-200">
          {tenancy.tenant.name} moved out on {formatDay(tenancy.lastDate)}. Their settlement is on their page.
        </p>
      </section>
    );
  }
  return <MoveOutForm tenancy={tenancy} />;
}

function MoveOutForm({ tenancy }) {
  const { tenant, room, house } = tenancy;
  // Own meter (submeter house, or own-meter room in a shared house): final reading.
  const hasSubmeter = roomHasMeter(house, room);
  // Main-meter room in a shared house: their share of the last main bill, typed in.
  const isShared = house.electricityType === 'shared' && !room.ownMeter;
  const preview = useSettlementPreview(tenancy._id);
  const [checkedValues, setCheckedValues] = useState(null);
  const [collecting, setCollecting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm({ resolver: zodResolver(moveOutFormSchema({ hasSubmeter })), defaultValues: moveOutDefaults(tenancy) });

  const check = (data) => {
    setCheckedValues(JSON.stringify(getValues()));
    preview.mutate(toSettlementPayload(data));
  };

  // The result belongs to the values that were checked. Change anything and
  // it is hidden until "Check settlement" is pressed again.
  const values = useWatch({ control });
  const result = checkedValues === JSON.stringify(values) ? preview.data : undefined;

  return (
    <section className="space-y-5">
      <BackLink tenancy={tenancy} />

      <header>
        <h1 className="font-display text-3xl font-black text-navy-900">Move out {tenant.name}</h1>
        <p className="mt-1 text-slate-500">
          {room.name} · {house.name} · deposit {formatRupees(tenancy.deposit.amount)}
          {tenancy.status === 'notice' && ` · notice to leave on ${formatDay(tenancy.lastDate)}`}
        </p>
      </header>

      <form onSubmit={handleSubmit(check)} noValidate className="space-y-5">
        <Card number={1} title="Leaving">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Move-out date (their last day)"
              type="date"
              icon={CalendarDays}
              max={todayISO()}
              hint="The last rent month is charged up to this day."
              error={errors.moveOutDate?.message}
              {...register('moveOutDate')}
            />
            {hasSubmeter && (
              <TextField
                label="Final meter reading"
                icon={Gauge}
                inputMode="numeric"
                placeholder="e.g. 4650"
                hint={result?.previousReading != null ? `Last billed reading: ${result.previousReading}` : 'Read the room meter on the day they leave.'}
                error={errors.finalMeterReading?.message}
                {...register('finalMeterReading')}
              />
            )}
            {isShared && (
              <TextField
                label="Their share of the electricity (optional)"
                icon={IndianRupee}
                inputMode="decimal"
                placeholder="e.g. 450"
                hint="The house has one main meter: enter their part since the last bill."
                error={errors.electricityAmount?.message}
                {...register('electricityAmount')}
              />
            )}
          </div>
        </Card>

        <Card number={2} title="Deductions" hint="Anything taken from the deposit, e.g. a broken tap or painting.">
          <ExtraChargesField
            control={control}
            register={register}
            errors={errors}
            name="deductions"
            itemLabel="Reason"
            itemName="deduction"
            placeholder="e.g. Broken tap"
            addLabel="Add a deduction"
            max={10}
          />
        </Card>

        <ErrorBox error={preview.error} />
        {!result && (
          <Button type="submit" size="lg" fullWidth loading={preview.isPending}>
            <Calculator size={20} aria-hidden="true" />
            Check settlement
          </Button>
        )}
      </form>

      {result && (
        <Card number={3} title="Settlement">
          <SettlementPreview preview={result} />
          {result.refund < 0 ? (
            <div className="mt-4 space-y-3 rounded-xl bg-red-50 p-4 ring-1 ring-red-200">
              <p className="flex items-start gap-2 font-semibold text-red-800">
                <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                The deposit doesn’t cover everything. Collect {formatRupees(result.stillOwes)} first, then move them out.
              </p>
              <Button variant="accent" onClick={() => setCollecting(true)}>
                <Plus size={18} aria-hidden="true" />
                Record their payment
              </Button>
            </div>
          ) : (
            <ConfirmForm tenancy={tenancy} payload={preview.variables} refund={result.refund} />
          )}
        </Card>
      )}

      {collecting && (
        <RecordPaymentDialog
          open
          tenancyId={tenancy._id}
          owes={result?.stillOwes ?? 0}
          familyName={`${tenant.name} · ${room.name}, ${house.name}`}
          onClose={() => {
            setCollecting(false);
            // Check again with the same answers: the payment changes the result.
            if (preview.variables) preview.mutate(preview.variables);
          }}
        />
      )}
    </section>
  );
}

/** Step 3: how the refund was given, then the move-out itself. */
function ConfirmForm({ tenancy, payload, refund }) {
  const navigate = useNavigate();
  const moveOut = useMoveOut(tenancy._id);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(refundFormSchema),
    defaultValues: { refundMode: 'cash', refundedOn: todayISO() },
  });

  const askConfirm = useConfirm();
  const confirm = async (refundData) => {
    const sure = await askConfirm({
      title: 'Move this family out?',
      message: `${tenancy.tenant.name} will be moved out and the room becomes empty${refund > 0 ? `. ${formatRupees(refund)} is refunded from the deposit` : ''}. This can't be undone.`,
      confirmLabel: 'Yes, move out',
      tone: 'danger',
    });
    if (!sure) return;
    moveOut.mutate(
      { ...payload, expectedRefund: refund, ...(refund > 0 ? refundData : { refundMode: null, refundedOn: null }) },
      { onSuccess: () => navigate(`/tenants/${tenancy._id}`) },
    );
  };
  // With nothing to refund there is nothing to ask: confirm straight away.
  const onSubmit =
    refund > 0
      ? handleSubmit(confirm)
      : (event) => {
          event.preventDefault();
          confirm({});
        };

  return (
    <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4 border-t border-slate-100 pt-5">
      <ErrorBox error={moveOut.error} />
      {refund > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <OptionCards
            legend={`Refund of ${formatRupees(refund)} given by`}
            options={PAYMENT_MODE_OPTIONS}
            columns={2}
            error={errors.refundMode?.message}
            {...register('refundMode')}
          />
          <TextField
            label="Refunded on"
            type="date"
            icon={CalendarDays}
            max={todayISO()}
            error={errors.refundedOn?.message}
            {...register('refundedOn')}
          />
        </div>
      )}
      <p className="text-sm text-slate-600">
        This makes the final bills, saves the settlement, marks {tenancy.room.name} as vacant and moves{' '}
        {tenancy.tenant.name} to past tenants. It can’t be undone.
      </p>
      <Button type="submit" variant="danger" size="lg" fullWidth loading={moveOut.isPending}>
        <DoorOpen size={20} aria-hidden="true" />
        Confirm move-out
      </Button>
    </form>
  );
}

function Card({ number, title, hint, children }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:p-5">
      <h2 className="flex items-center gap-2 text-base font-extrabold text-navy-900">
        <span className="grid size-7 place-items-center rounded-full bg-navy-900 text-xs font-black text-amber-300">
          {number}
        </span>
        {title}
      </h2>
      {hint && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function BackLink({ tenancy }) {
  return (
    <Link
      to={`/tenants/${tenancy._id}`}
      className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-navy-900"
    >
      <ArrowLeft size={16} aria-hidden="true" />
      {tenancy.tenant.name}
    </Link>
  );
}
