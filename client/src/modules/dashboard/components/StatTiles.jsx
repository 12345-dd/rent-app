import { AlertTriangle, BedDouble, CalendarClock, HandCoins } from 'lucide-react';
import { monthName } from '../../../shared/utils/date';
import { formatRupees } from '../../../shared/utils/money';

const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

function Tile({ icon: Icon, tone, label, value, children }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-500">
        <span className={`grid size-7 place-items-center rounded-lg ${tone}`}>
          <Icon size={15} aria-hidden="true" />
        </span>
        {label}
      </p>
      <p className="mt-2 font-display text-2xl font-extrabold text-navy-900">{value}</p>
      <div className="mt-1 text-sm text-slate-500">{children}</div>
    </div>
  );
}

/** "₹19,449.94 paid · ₹1,500 from deposit · ₹0 unpaid" under "Billed for December". */
function BilledDetail({ thisMonth }) {
  const { paid = 0, fromDeposit = 0, unpaid = 0 } = thisMonth.billsPaid ?? {};
  return (
    <>
      <span className="block font-semibold text-emerald-700">{formatRupees(paid)} paid</span>
      {fromDeposit > 0 && <span className="block">{formatRupees(fromDeposit)} from deposit</span>}
      {unpaid > 0 ? (
        <span className="block font-semibold text-red-700">{formatRupees(unpaid)} unpaid</span>
      ) : (
        <span className="block">{plural(thisMonth.bills, 'bill')}, all settled</span>
      )}
    </>
  );
}

/** The four key figures: rooms, billed this month (and how much is paid), collected this month, still owed. */
export function StatTiles({ data }) {
  const { rooms, families, thisMonth, owed, month } = data;
  // Share of this month's bills already paid. Payments can be for older bills
  // too, so this is capped at 100%.
  const share = thisMonth.due > 0 ? Math.min(100, Math.round((thisMonth.collected / thisMonth.due) * 100)) : null;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <Tile icon={BedDouble} tone="bg-brand-50 text-brand-700" label="Rooms filled" value={`${rooms.occupied} of ${rooms.total}`}>
        {rooms.vacant > 0 ? plural(rooms.vacant, 'room') + ' empty' : 'No empty rooms'}
        {families.onNotice > 0 && ` · ${families.onNotice} on notice`}
      </Tile>

      {/* Bills due this month (by due date), and how much of them is paid. */}
      <Tile icon={CalendarClock} tone="bg-amber-50 text-amber-700" label={`Billed for ${monthName(month)}`} value={formatRupees(thisMonth.due)}>
        {thisMonth.bills > 0 ? <BilledDetail thisMonth={thisMonth} /> : 'No bills due yet'}
      </Tile>

      <Tile icon={HandCoins} tone="bg-emerald-50 text-emerald-700" label={`Collected in ${monthName(month)}`} value={formatRupees(thisMonth.collected)}>
        {plural(thisMonth.payments, 'payment')}
        {share !== null && (
          <span
            className="mt-2 block h-1.5 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={share}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${share}% of this month's rent collected`}
          >
            <span className="block h-full rounded-full bg-emerald-500" style={{ width: `${share}%` }} />
          </span>
        )}
      </Tile>

      <Tile icon={AlertTriangle} tone="bg-red-50 text-red-700" label="Still owed" value={formatRupees(owed.total)}>
        {owed.total === 0
          ? 'Everyone is paid up'
          : owed.late > 0
            ? <span className="font-semibold text-red-700">{formatRupees(owed.late)} late · {plural(owed.lateFamilies, 'family', 'families')}</span>
            : `${plural(owed.families, 'family', 'families')}, none late`}
      </Tile>
    </div>
  );
}
