import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  CircleCheck,
  Clock,
  Eye,
  Gauge,
  Info,
  IndianRupee,
  ReceiptIndianRupee,
  Split,
  UsersRound,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { OptionCards } from '../../../shared/ui/OptionCards';
import { TextField } from '../../../shared/ui/TextField';
import { addMonthsTo, currentMonth, formatDay, formatMonth, lastMonth, monthName } from '../../../shared/utils/date';
import { formatRupees } from '../../../shared/utils/money';
import { floorLabel, useHouses } from '../../houses';
import { BillCard } from '../components/BillCard';
import { ExtraChargesField } from '../components/ExtraChargesField';
import { MissingBillsAlert } from '../components/MissingBillsAlert';
import { useBillingSheet, useGenerateBills, usePreviewBills } from '../queries';
import { billingDefaults, billingFormSchema, needsMainBill, toBillingPayload } from '../schemas';

/** "Was this bill already paid?" for an existing family's month before the app. */
const PAID_OPTIONS = [
  { value: 'yes', label: 'Already paid', description: 'Rent + electricity, marked paid', icon: CircleCheck },
  { value: 'no', label: 'Not paid yet', description: 'They owe this bill', icon: Clock },
];

const SPLIT_OPTIONS = [
  { value: 'room', label: 'Equally', description: 'Same amount for every room', icon: Split },
  { value: 'people', label: 'By people', description: 'Bigger families pay more', icon: UsersRound },
];

/**
 * Monthly billing: choose a month and a house, type the meter readings (or
 * the shared bill), preview, then generate. The choice is kept in the URL
 * (?house=…&month=…), so a refresh or the back button keeps it.
 */
export function BillingPage() {
  const [params, setParams] = useSearchParams();
  // Rent is paid after the rent month is complete: in December the family pays
  // its November bill. The picker shows the month the rent is collected in
  // (December); `month` (also in the URL) is the bill's own month (November).
  const thisMonth = currentMonth();
  const month = params.get('month') || lastMonth();
  const collectMonth = addMonthsTo(month, 1);
  const houseId = params.get('house') || '';
  const houses = useHouses();

  const choose = (changes) => setParams({ month, ...(houseId && { house: houseId }), ...changes }, { replace: true });

  return (
    <section className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-black text-navy-900">Monthly bills</h1>
        <p className="mt-1 text-slate-500">Rent, electricity and extra charges, one bill per family.</p>
      </div>

      <MissingBillsAlert current={{ house: houseId, month }} />

      <div className="grid gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:p-5 lg:grid-cols-[14rem_1fr]">
        <TextField
          label="Collect rent in"
          type="month"
          icon={CalendarDays}
          max={thisMonth}
          hint={`Shows the ${monthName(month)} bills, paid in ${monthName(collectMonth)}.`}
          value={collectMonth}
          onChange={(e) => e.target.value && choose({ month: addMonthsTo(e.target.value, -1) })}
        />
        <div>
          <p className="mb-1.5 text-sm font-semibold text-slate-700">House</p>
          <ErrorBox error={houses.error} />
          {houses.isPending && <div className="h-14 animate-pulse rounded-lg bg-slate-100" />}
          <div className="flex flex-wrap gap-2">
            {houses.data?.map((house) => {
              const selected = house._id === houseId;
              return (
                <button
                  key={house._id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => choose({ house: house._id })}
                  className={`flex min-h-14 items-center gap-2.5 rounded-xl px-4 text-left ring-1 transition ${
                    selected ? 'bg-navy-900 text-white ring-navy-900' : 'bg-white text-slate-700 ring-slate-200 hover:ring-slate-400'
                  }`}
                >
                  <Building2 size={18} className={selected ? 'text-amber-300' : 'text-slate-400'} aria-hidden="true" />
                  <span>
                    <span className="block text-sm font-bold">{house.name}</span>
                    <span className={`block text-xs ${selected ? 'text-slate-300' : 'text-slate-500'}`}>
                      {house.roomCounts.occupied + house.roomCounts.notice} with tenants
                    </span>
                  </span>
                </button>
              );
            })}
            {houses.data?.length === 0 && (
              <p className="text-sm text-slate-500">
                No houses yet. <Link to="/houses" className="font-bold text-brand-700">Add one first.</Link>
              </p>
            )}
          </div>
        </div>
      </div>

      {houseId ? (
        <BillingSheet key={`${houseId}-${month}`} houseId={houseId} month={month} />
      ) : (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-navy-900 text-amber-300 shadow-lg shadow-navy-900/20">
            <ReceiptIndianRupee size={26} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-extrabold text-navy-900">Choose a house</h2>
          <p className="mt-1 text-slate-500">Bills are made one house at a time.</p>
        </div>
      )}
    </section>
  );
}

function BillingSheet({ houseId, month }) {
  const sheet = useBillingSheet(houseId, month);
  const [result, setResult] = useState(null);

  if (sheet.isPending) return <div className="h-64 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200/70" />;
  if (sheet.error) return <ErrorBox error={sheet.error} />;

  const { house, billable, billed, notBillable } = sheet.data;
  const nothingAtAll = billable.length + billed.length + notBillable.length === 0;

  return (
    <div className="space-y-6">
      {result && (
        <div role="status" className="flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
          <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
          <p className="text-emerald-900">
            <span className="font-extrabold">
              {result.count} {result.count === 1 ? 'bill' : 'bills'} generated for {formatMonth(month)}
            </span>
            <br />
            Total {formatRupees(result.total)}. They are listed below.
          </p>
        </div>
      )}

      {nothingAtAll && (
        <p className="rounded-2xl bg-white px-4 py-8 text-center text-slate-500 ring-1 ring-slate-200">
          Nobody lives in {house.name} right now, so there is nothing to bill.
        </p>
      )}

      {billable.length > 0 && (
        <BillingForm sheet={sheet.data} month={month} onGenerated={setResult} />
      )}

      {notBillable.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-bold tracking-wide text-slate-500 uppercase">Not billed this month</h2>
          {notBillable.map((row) => (
            <div key={row.tenancy} className="flex items-start gap-3 rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-slate-200">
              <Info size={17} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
              <p>
                <span className="font-bold text-slate-800">
                  {row.room.name} · {row.tenant.name}
                </span>
                <br />
                <span className="text-slate-500">{row.reason}</span>
              </p>
            </div>
          ))}
        </div>
      )}

      {billed.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-extrabold text-navy-900">
            Bills for {formatMonth(month)}{' '}
            <span className="text-slate-400">({billed.length})</span>
          </h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] gap-3">
            {billed.map((bill) => (
              <BillCard
                key={bill._id}
                billId={bill._id}
                roomName={bill.room.name}
                tenantName={bill.tenancy?.tenant?.name}
                lines={bill.lines}
                total={bill.total}
                dueDate={bill.dueDate}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function BillingForm({ sheet, month, onGenerated }) {
  const { house, billable, mainMeter = [] } = sheet;
  const hasSubmeter = house.electricityType === 'submeter';
  const hasShared = house.electricityType === 'shared';
  // In a shared-meter house, rooms with their own meter are left out of the main bill's split.
  const onMainMeter = hasShared ? billable.filter((row) => !row.room.ownMeter) : [];
  const preview = usePreviewBills();
  const generate = useGenerateBills();
  const [previewData, setPreviewData] = useState(null);

  const {
    register,
    control,
    handleSubmit,
    trigger,
    subscribe,
    getFieldState,
    formState: { errors, isSubmitted },
  } = useForm({
    resolver: zodResolver(billingFormSchema({ hasSubmeter, hasShared })),
    defaultValues: billingDefaults(billable),
  });
  // Who is switched to "Make bill"; the rest are skipped this time.
  const rows = useWatch({ control, name: 'rows' });
  const billedCount = rows.filter((r) => r.include).length;
  const skippedIds = new Set(rows.filter((r) => !r.include).map((r) => r.tenancy));
  const hasMainMeter = needsMainBill(rows, hasShared);

  // After a failed "Preview", re-check a wrong field while it is corrected.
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

  const payloadFrom = (data) => toBillingPayload(data, { house: house._id, month, hasSubmeter, hasShared });

  function onPreview(data) {
    preview.mutate(payloadFrom(data), {
      onSuccess: (result) => {
        setPreviewData(result);
        document.getElementById('bill-preview')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    });
  }

  function onGenerate() {
    // Sends the same values that were previewed; the server recalculates them again.
    handleSubmit((data) =>
      generate.mutate(payloadFrom(data), {
        onSuccess: (result) => {
          setPreviewData(null);
          onGenerated(result);
        },
      }),
    )();
  }

  return (
    <div className="space-y-5">
      {/* Kept mounted (only hidden) while previewing, so nothing typed is lost on "Change something". */}
      <form onSubmit={handleSubmit(onPreview)} noValidate className={`space-y-5 ${previewData ? 'hidden' : ''}`}>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:p-6">
          <h2 className="text-lg font-extrabold text-navy-900">
            {billable.length} {billable.length === 1 ? 'family' : 'families'} can be billed for {formatMonth(month)}
          </h2>
          {billable.length > 1 && (
            <p className="text-sm font-semibold text-slate-600">
              {billedCount === billable.length
                ? 'All switched to Make bill. Switch off anyone you want to skip this time.'
                : `Making ${billedCount} of ${billable.length} bills. Skipped families get no bill now.`}
            </p>
          )}
          <p className="text-sm text-slate-500">
            {hasSubmeter && `Read each room's meter and type the number. ${formatRupees(house.ratePerUnit)} per unit.`}
            {hasShared &&
              (onMainMeter.length === billable.length
                ? 'Type the main electricity bill and choose how to split it.'
                : hasMainMeter
                  ? "Type each own meter's bill below, then the main meter's bill and how to split it."
                  : "Type each room's own meter bill.")}
            {house.electricityType === 'none' && 'Electricity is included in rent, so only rent and any extra charges are billed.'}
          </p>

          <ul className="mt-4 space-y-3">
            {billable.map((row, index) => (
              <RoomRow
                key={row.tenancy}
                row={row}
                index={index}
                isFlat={house.type === 'flat'}
                hasSubmeter={hasSubmeter}
                ownMeter={hasShared && row.room.ownMeter}
                ratePerUnit={house.ratePerUnit}
                control={control}
                register={register}
                errors={errors}
              />
            ))}
          </ul>
        </div>

        {hasMainMeter && (
          <div className="space-y-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:p-6">
            <h2 className="text-lg font-extrabold text-navy-900">Main meter</h2>
            <TextField
              label="Main electricity bill"
              icon={IndianRupee}
              inputMode="decimal"
              placeholder="e.g. 2400"
              className="sm:max-w-xs"
              error={errors.sharedAmount?.message}
              {...register('sharedAmount')}
            />
            <OptionCards legend="Split it" options={SPLIT_OPTIONS} columns={2} {...register('splitBy')} />
            <div className="text-xs text-slate-500">
              <p>
                Divided between all {mainMeter.length} {mainMeter.length === 1 ? 'family' : 'families'} on the main meter. Each
                bill gets only that family's share. By people, the head of the family counts as one person.
              </p>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {mainMeter.map((m) => (
                  <li key={m.tenancy} className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">
                    {m.room.name} · {m.tenant.name} · {m.people} {m.people === 1 ? 'person' : 'people'}
                    {m.status === 'billed' && ' · billed already'}
                    {m.status === 'later' && ' · not billed now'}
                    {m.status === 'now' && skippedIds.has(m.tenancy) && ' · skipped'}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:p-6">
          <div>
            <h2 className="text-lg font-extrabold text-navy-900">Charges for every bill (optional)</h2>
            <p className="text-sm text-slate-500">For example cleaning ₹100, added to each family's bill.</p>
          </div>
          <ExtraChargesField control={control} register={register} errors={errors} name="extras" max={10} />
        </div>

        <ErrorBox error={preview.error} />
        {errors.noneIncluded && billedCount === 0 && (
          <p className="text-sm font-semibold text-red-600">{errors.noneIncluded.message}</p>
        )}
        {isSubmitted && Object.keys(errors).some((key) => key !== 'noneIncluded') && (
          <p className="text-sm font-semibold text-red-600">Some fields need fixing. They are marked in red above.</p>
        )}

        <Button type="submit" variant="primary" size="lg" fullWidth loading={preview.isPending}>
          <Eye size={20} aria-hidden="true" />
          Preview {billedCount} {billedCount === 1 ? 'bill' : 'bills'}
        </Button>
      </form>

      {previewData && (
        <div id="bill-preview" className="scroll-mt-4 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl bg-linear-to-br from-navy-800 to-navy-950 p-5 text-white shadow-lg shadow-navy-900/20">
            <div>
              <p className="text-xs font-bold tracking-wider text-amber-300 uppercase">Preview · not saved yet</p>
              <h2 className="mt-1 text-xl font-extrabold">
                {previewData.bills.length} {previewData.bills.length === 1 ? 'bill' : 'bills'} for {formatMonth(month)}
              </h2>
              <p className="text-sm text-slate-300">{house.name}</p>
            </div>
            <p className="text-right">
              <span className="block text-xs text-slate-300">Total of all bills</span>
              <span className="text-3xl font-black">{formatRupees(previewData.total)}</span>
            </p>
          </div>

          <div className="grid grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] gap-3">
            {previewData.bills.map((bill) => (
              <BillCard
                key={bill.tenancy}
                draft
                roomName={bill.room.name}
                tenantName={bill.tenant.name}
                lines={bill.lines}
                total={bill.total}
                dueDate={bill.dueDate}
                note={
                  bill.catchUp &&
                  (bill.catchUp.paid
                    ? 'Already paid before the app: a payment for the whole bill is recorded, so it shows as paid.'
                    : 'Not paid yet: they owe this bill.')
                }
              />
            ))}
          </div>

          {previewData.unchargedShares?.length > 0 && (
            <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm ring-1 ring-amber-200">
              <Info size={18} className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
              <div className="text-amber-900">
                <p className="font-bold">Main meter shares not on these bills</p>
                <ul className="mt-1 space-y-1">
                  {previewData.unchargedShares.map((share) => (
                    <li key={share.tenancy}>
                      {share.room.name} · {share.tenant.name}: <span className="font-bold">{formatRupees(share.amount)}</span>
                      {share.reason && <span className="block text-xs text-amber-800">{share.reason}</span>}
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-xs">
                  If their bill for {formatMonth(month)} is made later, enter the same main bill then. If the app will never bill
                  them for this month, add it to their old dues.
                </p>
              </div>
            </div>
          )}

          <ErrorBox error={generate.error} />
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button variant="secondary" size="lg" onClick={() => setPreviewData(null)} disabled={generate.isPending}>
              <ArrowLeft size={20} aria-hidden="true" />
              Change something
            </Button>
            <Button variant="accent" size="lg" className="flex-1" onClick={onGenerate} loading={generate.isPending}>
              <CheckCircle2 size={20} aria-hidden="true" />
              Generate {previewData.bills.length} {previewData.bills.length === 1 ? 'bill' : 'bills'}
            </Button>
          </div>
          <p className="text-center text-xs text-slate-500">
            Once generated, a bill can't be made again for {formatMonth(month)}. Check everything first.
          </p>
        </div>
      )}
    </div>
  );
}

/** One family being billed: who, rent, the reading (submeter) and charges just for them. */
function RoomRow({ row, index, isFlat, hasSubmeter, ownMeter, ratePerUnit, control, register, errors }) {
  const reading = useWatch({ control, name: `rows.${index}.reading` });
  const include = useWatch({ control, name: `rows.${index}.include` });
  const rowErrors = errors.rows?.[index] ?? {};

  const typed = /^\d+$/.test(String(reading ?? '').trim()) ? Number(reading) : null;
  const units = typed !== null && row.previousReading !== null ? typed - row.previousReading : null;

  return (
    <li
      className={`rounded-xl p-3 transition-colors sm:p-4 ${include ? 'bg-slate-50 ring-1 ring-slate-200' : 'border border-dashed border-slate-300 bg-white'}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <label className="flex cursor-pointer items-center gap-2.5 select-none">
          <input type="checkbox" className="peer sr-only" {...register(`rows.${index}.include`)} />
          <span
            aria-hidden="true"
            className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition-colors peer-checked:bg-emerald-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-600 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
          />
          <span className={`text-sm font-bold ${include ? 'text-emerald-700' : 'text-slate-500'}`}>
            {include ? 'Make bill' : 'Skip this time'}
          </span>
        </label>
        {!include && <span className="text-xs text-slate-500">No bill for them now. They stay in the list for next time.</span>}
      </div>

      <div className={`mt-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-1 ${include ? '' : 'opacity-50'}`}>
        <div className="min-w-0">
          <p className="font-extrabold text-navy-900">
            {row.room.name}
            {!isFlat && <span className="font-semibold text-slate-400"> · {floorLabel(row.room.floor)}</span>}
          </p>
          <p className="text-sm text-slate-600">
            {row.tenant.name} · {row.people} {row.people === 1 ? 'person' : 'people'}
          </p>
        </div>
        <p className="text-right text-sm">
          <span className="font-bold text-slate-900">{formatRupees(row.rent)}</span>
          <span className="text-slate-500"> rent</span>
          <span className="block text-xs text-slate-500">
            for {formatDay(row.period.from, 'D MMM')} – {formatDay(row.period.to)}
          </span>
        </p>
      </div>

      {include && row.catchUp && (
        <div className="mt-3 space-y-3 rounded-xl bg-amber-50 p-3 ring-1 ring-amber-200">
          <p className="text-sm text-amber-900">
            <span className="font-bold">Existing family, in the app from {formatDay(row.catchUp.appStart)}.</span> They lived
            here in {formatDay(row.period.from, 'D MMM')} – {formatDay(row.period.to, 'D MMM')}, so this month can be billed now.
            {hasSubmeter && ' There is no meter reading from before the app: add the electricity as a charge just for this family below.'}
          </p>
          <OptionCards
            legend={`Was this bill already paid?`}
            options={PAID_OPTIONS}
            columns={2}
            error={rowErrors.paid?.message}
            {...register(`rows.${index}.paid`)}
          />
          <p className="text-xs text-amber-800">
            Their app start moves to {formatDay(row.catchUp.newStart)} when the bill is made. If their old dues already include
            this rent, lower them after (Tenants → Edit rent terms).
          </p>
        </div>
      )}

      {include && hasSubmeter && !row.catchUp && (
        <div className="mt-3 grid items-start gap-3 sm:grid-cols-[1fr_1fr]">
          <TextField
            label={row.previousReading === null ? "This month's reading" : `Reading now (last: ${row.previousReading})`}
            icon={Gauge}
            inputMode="numeric"
            placeholder={row.previousReading === null ? 'e.g. 4650' : `More than ${row.previousReading}`}
            error={rowErrors.reading?.message}
            {...register(`rows.${index}.reading`)}
          />
          <div className="flex min-h-14 items-center rounded-lg bg-white px-4 text-sm ring-1 ring-slate-200 sm:mt-7">
            {row.previousReading === null ? (
              <span className="text-slate-500">First reading: nothing charged this month</span>
            ) : units === null ? (
              <span className="text-slate-400">Units and amount appear here</span>
            ) : units < 0 ? (
              <span className="font-semibold text-red-600">Less than last time</span>
            ) : (
              <span>
                <span className="font-bold text-slate-900">{units} units</span>
                <span className="text-slate-500"> × {formatRupees(ratePerUnit)} = </span>
                <span className="font-bold text-navy-900">{formatRupees(units * ratePerUnit)}</span>
                {units > 1000 && <span className="ml-2 font-semibold text-amber-700">Very high: check it</span>}
              </span>
            )}
          </div>
        </div>
      )}

      {include && ownMeter && (
        <TextField
          label="Own meter bill"
          icon={IndianRupee}
          inputMode="decimal"
          placeholder="e.g. 850"
          hint="This room's own electricity bill, charged in full to this family."
          className="mt-3 sm:max-w-xs"
          error={rowErrors.ownBill?.message}
          {...register(`rows.${index}.ownBill`)}
        />
      )}

      <div className={`mt-3 ${include ? '' : 'hidden'}`}>
        <ExtraChargesField
          control={control}
          register={register}
          errors={errors}
          name={`rows.${index}.extras`}
          addLabel="Charge just this family"
          max={5}
        />
      </div>
    </li>
  );
}
