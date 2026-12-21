import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  DoorOpen,
  Gauge,
  IndianRupee,
  Info,
  Pencil,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { OptionCards } from '../../../shared/ui/OptionCards';
import { SelectField } from '../../../shared/ui/SelectField';
import { TextField } from '../../../shared/ui/TextField';
import { addDaysISO, addMonthsTo, formatDay, rentMonthStart, todayISO } from '../../../shared/utils/date';
import { formatRupees, parseRupees } from '../../../shared/utils/money';
import { ordinal } from '../../../shared/utils/ordinal';
import { formatPhone } from '../../../shared/utils/phone';
import { ELECTRICITY_LABEL, floorLabel, roomHasMeter, useHouse, useRooms } from '../../houses';
import {
  EmergencyContactFields,
  HeadOfFamilyFields,
  IdProofFields,
  MembersField,
  SectionTitle,
} from '../components/TenantFields';
import {
  BALANCE_OPTIONS,
  DUE_DAY_OPTIONS,
  ID_PROOF_LABEL,
  NOTICE_OPTIONS,
  PAYMENT_MODE_LABEL,
  PAYMENT_MODE_OPTIONS,
  TENANT_KIND_OPTIONS,
} from '../constants';
import { useMoveIn } from '../queries';
import { moveInDefaults, moveInFormSchema, toMoveInPayload } from '../schemas';
import { useConfirm } from '../../../shared/ui/confirm/ConfirmContext';

/** The form is split into short steps; each checks only its own fields before moving on. */
const STEPS = [
  { title: 'Head of family', fields: ['name', 'phone', 'occupation', 'nativeAddress', 'emergencyName', 'emergencyPhone'] },
  { title: 'Family members', fields: ['members'] },
  { title: 'ID proof', fields: ['idType', 'idLast4'] },
  {
    title: 'Rent & deposit',
    fields: [
      'startDate',
      'originalMoveInDate',
      'rent',
      'dueDay',
      'noticePeriodDays',
      'startMeterReading',
      'depositAmount',
      'depositMode',
      'depositDate',
      'balanceKind',
      'balanceAmount',
    ],
  },
  { title: 'Review', fields: [] },
];
const LAST_STEP = STEPS.length - 1;


export function MoveInPage() {
  const { houseId, roomId } = useParams();
  const houseQuery = useHouse(houseId);
  const roomsQuery = useRooms(houseId);

  const house = houseQuery.data;
  const room = roomsQuery.data?.find((r) => r._id === roomId);
  const error = houseQuery.error ?? roomsQuery.error;

  if (houseQuery.isPending || roomsQuery.isPending) {
    return <div className="h-96 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200/70" />;
  }

  return (
    <section className="space-y-5">
      <Link
        to={`/houses/${houseId}`}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-navy-900"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {house?.name ?? 'Back'}
      </Link>

      {error && <ErrorBox error={error} />}
      {!error && !room && <ErrorBox error={{ message: 'This room no longer exists.' }} />}

      {room && room.status !== 'vacant' && (
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70">
          <h1 className="text-xl font-extrabold text-navy-900">{room.name} already has a tenant</h1>
          <p className="mt-1 text-slate-500">A family can move in only after the room is vacant.</p>
          {room.currentTenancy && (
            <Link
              to={`/tenants/${room.currentTenancy._id}`}
              className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-lg bg-navy-900 px-5 font-bold text-white hover:bg-navy-950"
            >
              See who lives there
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          )}
        </div>
      )}

      {room && room.status === 'vacant' && <MoveInForm key={room._id} house={house} room={room} />}
    </section>
  );
}

function MoveInForm({ house, room }) {
  const navigate = useNavigate();
  const moveIn = useMoveIn();
  const confirm = useConfirm();
  const [kind, setKind] = useState('new');
  const [step, setStep] = useState(0);
  const [photo, setPhoto] = useState(null);
  const stepsRef = useRef(null);

  const isExisting = kind === 'existing';
  // Submeter house, or an own-meter room in a shared house: the starting reading is needed.
  const hasSubmeter = roomHasMeter(house, room);
  // The rules change with the choices above, so the schema is rebuilt when they do.
  const schema = useMemo(() => moveInFormSchema({ isExisting, hasSubmeter }), [isExisting, hasSubmeter]);

  const {
    register,
    control,
    trigger,
    handleSubmit,
    clearErrors,
    subscribe,
    getFieldState,
    setValue,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: moveInDefaults(room) });

  // A family's rent month runs from the day they move in (joined 6 Nov -> pays on 6 Dec),
  // so the due day follows the start date, unless someone picked a due day by hand.
  // Existing family: their rent months run from the day they first moved in
  // (lived here since 16 Jan 2024 -> pays on the 16th).
  const followDueDay = (event) => {
    const day = Number(String(event.target.value).slice(8, 10));
    if (day && !getFieldState('dueDay').isDirty) setValue('dueDay', String(Math.min(day, 28)));
  };
  const startDateField = register('startDate', { onChange: followDueDay });
  const sinceField = register('originalMoveInDate', { onChange: followDueDay });

  // When "Next" finds a mistake, re-check that field as it is corrected, so
  // the red message goes away while typing. (By default React Hook Form only
  // does this after a full submit, and the steps use trigger() instead.)
  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: ({ name, type }) => {
          if (type === 'change' && name && getFieldState(name).invalid) trigger(name);
        },
      }),
    [subscribe, getFieldState, trigger],
  );

  function goTo(nextStep) {
    setStep(nextStep);
    // Bring the new step into view. The page area scrolls (not the window), and
    // scrollIntoView scrolls whichever container holds the element.
    requestAnimationFrame(() => stepsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  async function next() {
    const valid = await trigger(STEPS[step].fields);
    if (valid) goTo(step + 1);
  }

  function changeKind(value) {
    setKind(value);
    clearErrors();
  }

  async function save(data) {
    const sure = await confirm({
      title: 'Move this family in?',
      message: `${data.name} will be saved as living in ${room.name}, ${house.name}.`,
      confirmLabel: 'Yes, move in',
    });
    if (!sure) return;
    moveIn.mutate(
      { data: toMoveInPayload(data, { roomId: room._id, isExisting }), idPhoto: photo },
      { onSuccess: (tenancy) => navigate(`/tenants/${tenancy._id}`, { replace: true }) },
    );
  }

  // Some rules compare fields across steps; if one fails, jump to its step.
  function showFirstError(formErrors) {
    const first = STEPS.findIndex((s) => s.fields.some((field) => formErrors[field]));
    if (first !== -1) goTo(first);
  }

  function onSubmit(event) {
    event.preventDefault();
    // Enter on a phone keyboard moves to the next step instead of submitting early.
    if (step < LAST_STEP) next();
    else handleSubmit(save, showFirstError)();
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
      {/* Title first on every screen; the room card follows it on phones and sits on the right on large screens. */}
      <h1 className="font-display text-2xl font-black text-navy-900 sm:text-3xl lg:col-span-2">Move in a family</h1>
      <form onSubmit={onSubmit} noValidate className="min-w-0 space-y-5">

        <OptionCards
          legend="Who is moving in?"
          options={TENANT_KIND_OPTIONS}
          columns={2}
          selected={kind}
          onSelect={changeKind}
        />

        <div ref={stepsRef} className="scroll-mt-4">
          <Stepper step={step} onStepClick={(i) => i < step && goTo(i)} />
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:p-6">
          {step === 0 && (
            <div className="space-y-6">
              <div>
                <SectionTitle
                  title="Head of the family"
                  hint={isExisting ? 'Only the name and mobile are needed now. The rest can be added later.' : undefined}
                />
                <HeadOfFamilyFields register={register} errors={errors} />
              </div>
              <div>
                <SectionTitle title="Emergency contact" hint="Someone to call if the family can't be reached." />
                <EmergencyContactFields register={register} errors={errors} />
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <SectionTitle
                title="Who else lives with them?"
                hint="Add everyone except the head of the family. Skip this if they live alone."
              />
              <MembersField control={control} register={register} errors={errors} />
            </div>
          )}

          {step === 2 && (
            <div>
              <SectionTitle
                title="ID proof"
                hint={
                  isExisting
                    ? 'Optional for existing tenants. You can add it later.'
                    : 'Type only the last 4 digits. The full Aadhaar number is never stored.'
                }
              />
              <IdProofFields
                register={register}
                control={control}
                errors={errors}
                photo={photo}
                onPhotoChange={setPhoto}
                required={!isExisting}
              />
            </div>
          )}

          {step === 3 && (
            <TermsStep
              register={register}
              startDateField={startDateField}
              sinceField={sinceField}
              control={control}
              errors={errors}
              isExisting={isExisting}
              hasSubmeter={hasSubmeter}
            />
          )}

          {step === LAST_STEP && (
            <ReviewStep control={control} house={house} room={room} isExisting={isExisting} photo={photo} onEdit={goTo} />
          )}
        </div>

        <ErrorBox error={moveIn.error} />

        <div className="flex gap-3">
          {step > 0 && (
            <Button variant="secondary" size="lg" onClick={() => goTo(step - 1)} disabled={moveIn.isPending}>
              <ArrowLeft size={20} aria-hidden="true" />
              Back
            </Button>
          )}
          {step < LAST_STEP ? (
            <Button type="submit" size="lg" className="flex-1">
              Next: {STEPS[step + 1].title}
              <ArrowRight size={20} aria-hidden="true" />
            </Button>
          ) : (
            <Button type="submit" variant="accent" size="lg" className="flex-1" loading={moveIn.isPending}>
              <Check size={20} aria-hidden="true" />
              Confirm move-in
            </Button>
          )}
        </div>
      </form>

      <RoomSummary house={house} room={room} />
    </div>
  );
}

/** Phones: "Step 2 of 5" with a progress bar. Larger screens: every step, numbered. */
function Stepper({ step, onStepClick }) {
  return (
    <nav aria-label="Move-in steps">
      <div className="sm:hidden">
        <p className="text-sm font-bold text-navy-900">
          Step {step + 1} of {STEPS.length} · <span className="text-slate-500">{STEPS[step].title}</span>
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-navy-900 transition-all duration-300"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      <ol className="hidden gap-2 sm:flex">
        {STEPS.map((s, i) => {
          const done = i < step;
          const current = i === step;
          return (
            <li key={s.title} className="flex-1">
              <button
                type="button"
                onClick={() => onStepClick(i)}
                disabled={!done}
                aria-current={current ? 'step' : undefined}
                className={`flex w-full items-center gap-2 border-t-4 pt-2 text-left text-sm font-bold transition ${
                  current ? 'border-navy-900 text-navy-900' : done ? 'border-emerald-500 text-slate-600 hover:text-navy-900' : 'border-slate-200 text-slate-400'
                }`}
              >
                <span
                  className={`grid size-6 shrink-0 place-items-center rounded-full text-xs ${
                    current ? 'bg-navy-900 text-white' : done ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {done ? <Check size={14} aria-hidden="true" /> : i + 1}
                </span>
                <span className="truncate">{s.title}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** What "living here since" means for billing: which rent month the app starts with. */
function SinceNote({ since, dueDay }) {
  const start = rentMonthStart(since);
  const end = addDaysISO(addMonthsTo(start.slice(0, 7), 1) + start.slice(7), -1);
  // The rent month before: billed on the Billing page (paid already, or not), if they lived here then.
  const before = addMonthsTo(start.slice(0, 7), -1) + start.slice(7);
  const livedBefore = since <= before;
  return (
    <p className="mt-3 flex items-start gap-2 rounded-lg bg-brand-50 px-3 py-2 text-sm text-navy-900 ring-1 ring-brand-100">
      <Info size={16} className="mt-0.5 shrink-0 text-brand-700" aria-hidden="true" />
      <span>
        Rent months run {formatDay(start, 'D MMM')} – {formatDay(end, 'D MMM')}, rent due on the {ordinal(Number(dueDay))}. The app bills
        from <b>{formatDay(start)}</b>.
        {livedBefore
          ? ` The month before (${formatDay(before, 'D MMM')} – ${formatDay(addDaysISO(start, -1), 'D MMM')}) can be billed on the Billing page as paid or not paid; anything owed from before that goes in Old dues below.`
          : ''}
      </span>
    </p>
  );
}

function TermsStep({ register, startDateField, sinceField, control, errors, isExisting, hasSubmeter }) {
  const [depositAmount, balanceKind, since, dueDay] = useWatch({
    control,
    name: ['depositAmount', 'balanceKind', 'originalMoveInDate', 'dueDay'],
  });
  const today = todayISO();
  const depositPaid = (parseRupees(depositAmount || '0') ?? 0) > 0;

  return (
    <div className="space-y-6">
      <div>
        <SectionTitle
          title="Dates"
          hint={
            isExisting
              ? 'Rent months run from the day they moved in: living here since 16 Jan, they pay on the 16th for the month before.'
              : 'Rent months run from the move-in day, always at full rent: moving in on 6 Nov, they pay on 6 Dec for 6 Nov – 5 Dec.'
          }
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {isExisting ? (
            <TextField
              label="Living here since"
              type="date"
              icon={CalendarDays}
              max={today}
              error={errors.originalMoveInDate?.message}
              {...sinceField}
            />
          ) : (
            <TextField
              label="Move-in date"
              type="date"
              icon={CalendarDays}
              min={today}
              max={addDaysISO(today, 90)}
              error={errors.startDate?.message}
              {...startDateField}
            />
          )}
        </div>
        {isExisting && since && since <= today && <SinceNote since={since} dueDay={dueDay} />}
      </div>

      <div>
        <SectionTitle title="Rent" />
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField
            label={isExisting ? 'Rent they pay now' : 'Monthly rent'}
            icon={IndianRupee}
            inputMode="decimal"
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
          <SectionTitle
            title="Meter reading"
            hint={
              isExisting
                ? `The reading on ${since && since <= today ? formatDay(rentMonthStart(since), 'D MMM') : 'the start of this rent month'}, or the closest you have.`
                : 'The reading on the move-in day.'
            }
          />
          <TextField
            label="Starting meter reading"
            icon={Gauge}
            inputMode="numeric"
            placeholder="e.g. 4521"
            className="sm:max-w-xs"
            error={errors.startMeterReading?.message}
            {...register('startMeterReading')}
          />
        </div>
      )}

      <div>
        <SectionTitle
          title="Deposit"
          hint={isExisting ? 'The deposit they paid before the app was used.' : 'The deposit received now.'}
        />
        <div className="space-y-4">
          <TextField
            label={isExisting ? 'Deposit held' : 'Deposit amount'}
            icon={ShieldCheck}
            inputMode="decimal"
            placeholder="0 if no deposit"
            className="sm:max-w-xs"
            error={errors.depositAmount?.message}
            {...register('depositAmount')}
          />
          {!isExisting && depositPaid && (
            <div className="grid gap-4 sm:grid-cols-2">
              <OptionCards
                legend="Paid by"
                options={PAYMENT_MODE_OPTIONS}
                columns={2}
                error={errors.depositMode?.message}
                {...register('depositMode')}
              />
              <TextField
                label="Received on"
                type="date"
                icon={CalendarDays}
                max={today}
                error={errors.depositDate?.message}
                {...register('depositDate')}
              />
            </div>
          )}
        </div>
      </div>

      {isExisting && (
        <div>
          <SectionTitle
            title="Old dues"
            hint="Only what they still owe from before this month (e.g. last month’s rent if unpaid), or paid ahead. This month is billed by the app."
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
    </div>
  );
}

/** Everything entered, grouped by step, each with an Edit link back to that step. */
function ReviewStep({ control, house, room, isExisting, photo, onEdit }) {
  const v = useWatch({ control });
  const rupees = (text) => formatRupees(parseRupees(text || '0') ?? 0);
  const deposit = parseRupees(v.depositAmount || '0') ?? 0;

  return (
    <div className="space-y-5">
      <SectionTitle title="Check everything" hint="Tap Edit to change a section. Nothing is saved until you confirm." />

      <ReviewGroup title="Head of family" onEdit={() => onEdit(0)}>
        <ReviewRow label="Name" value={v.name} />
        <ReviewRow label="Mobile" value={formatPhone(v.phone?.replace(/\D/g, '').slice(-10))} />
        <ReviewRow label="Occupation" value={v.occupation} />
        <ReviewRow label="Native place" value={v.nativeAddress} />
        <ReviewRow
          label="Emergency contact"
          value={[v.emergencyName, v.emergencyPhone].filter(Boolean).join(' · ')}
        />
      </ReviewGroup>

      <ReviewGroup title="Family members" onEdit={() => onEdit(1)}>
        {v.members?.length ? (
          v.members.map((m, i) => (
            <ReviewRow key={i} label={m.relation || `Person ${i + 2}`} value={`${m.name}, ${m.age} yrs`} />
          ))
        ) : (
          <ReviewRow label="Members" value="Lives alone" />
        )}
      </ReviewGroup>

      <ReviewGroup title="ID proof" onEdit={() => onEdit(2)}>
        <ReviewRow
          label="ID"
          value={v.idType ? `${ID_PROOF_LABEL[v.idType]} ···· ${v.idLast4?.toUpperCase()}` : ''}
        />
        <ReviewRow label="Photo" value={photo ? 'Attached' : 'Not attached'} />
      </ReviewGroup>

      <ReviewGroup title="Rent & deposit" onEdit={() => onEdit(3)}>
        <ReviewRow label="Room" value={`${room.name} · ${house.name}`} />
        {isExisting ? (
          <>
            <ReviewRow label="Living here since" value={formatDay(v.originalMoveInDate)} />
            <ReviewRow label="Billed from" value={`${formatDay(rentMonthStart(v.originalMoveInDate))} (this rent month)`} />
          </>
        ) : (
          <ReviewRow label="Move-in date" value={formatDay(v.startDate)} />
        )}
        <ReviewRow label="Rent" value={`${rupees(v.rent)} / month, due on the ${ordinal(Number(v.dueDay))}`} />
        <ReviewRow label="Notice period" value={v.noticePeriodDays === '0' ? 'None' : `${v.noticePeriodDays} days`} />
        {roomHasMeter(house, room) && <ReviewRow label="Starting meter reading" value={v.startMeterReading} />}
        <ReviewRow
          label="Deposit"
          value={
            deposit === 0
              ? 'No deposit'
              : isExisting
                ? `${formatRupees(deposit)} (paid before the app)`
                : `${formatRupees(deposit)} by ${PAYMENT_MODE_LABEL[v.depositMode]} on ${formatDay(v.depositDate)}`
          }
        />
        {isExisting && (
          <ReviewRow
            label="Old dues"
            value={
              v.balanceKind === 'none'
                ? 'Nothing due'
                : v.balanceKind === 'owe'
                  ? `They owe ${rupees(v.balanceAmount)}`
                  : `Paid ${rupees(v.balanceAmount)} in advance`
            }
          />
        )}
      </ReviewGroup>
    </div>
  );
}

function ReviewGroup({ title, onEdit, children }) {
  return (
    <div className="rounded-xl ring-1 ring-slate-200">
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2.5">
        <h4 className="text-sm font-extrabold text-navy-900">{title}</h4>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-bold text-brand-700 hover:bg-brand-50"
        >
          <Pencil size={14} aria-hidden="true" />
          Edit
        </button>
      </div>
      <dl className="divide-y divide-slate-100">{children}</dl>
    </div>
  );
}

function ReviewRow({ label, value }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 px-4 py-2.5 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-semibold text-slate-900">{value || '—'}</dd>
    </div>
  );
}

/** Which room the family is moving into; a sidebar on large screens. */
function RoomSummary({ house, room }) {
  return (
    <aside className="max-lg:row-start-2 rounded-2xl bg-linear-to-br from-navy-800 to-navy-950 p-4 text-white shadow-lg shadow-navy-900/20 lg:sticky lg:top-24 lg:p-5">
      <p className="text-xs font-bold tracking-wider text-amber-300 uppercase">Moving into</p>
      <div className="mt-2 flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 text-amber-300 ring-1 ring-white/15">
          <DoorOpen size={22} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-lg font-extrabold">{room.name}</p>
          <p className="truncate text-sm text-slate-300">
            {house.name}
            {house.type !== 'flat' && ` · ${floorLabel(room.floor)}`}
          </p>
        </div>
      </div>
      <dl className="mt-4 hidden grid-cols-2 gap-2 text-sm lg:grid">
        <div className="rounded-lg bg-white/[0.07] px-3 py-2 ring-1 ring-white/10">
          <dt className="text-xs text-slate-300">Usual rent</dt>
          <dd className="font-bold">{formatRupees(room.defaultRent)}</dd>
        </div>
        <div className="rounded-lg bg-white/[0.07] px-3 py-2 ring-1 ring-white/10">
          <dt className="text-xs text-slate-300">Usual deposit</dt>
          <dd className="font-bold">{room.defaultDeposit ? formatRupees(room.defaultDeposit) : '—'}</dd>
        </div>
        <div className="col-span-2 rounded-lg bg-white/[0.07] px-3 py-2 ring-1 ring-white/10">
          <dt className="text-xs text-slate-300">Electricity</dt>
          <dd className="font-bold">
            {ELECTRICITY_LABEL[house.electricityType]}
            {house.electricityType === 'shared' && room.ownMeter && ` · own meter, ${formatRupees(room.ratePerUnit ?? 0)}/unit`}
            {roomHasMeter(house, room) && room.meterNumber && ` · meter ${room.meterNumber}`}
          </dd>
        </div>
      </dl>
    </aside>
  );
}
