import { DoorOpen, Gauge, Pencil, ShieldCheck, UserRound } from 'lucide-react';
import { formatRupees } from '../../../shared/utils/money';
import { ROOM_STATUS } from '../constants';

/**
 * One room, coloured by status (green occupied, orange notice, grey vacant).
 * The middle panel answers "who lives here"; until move-in exists (Step 3)
 * it can only say the room is free. Tapping the card opens the edit form.
 */
export function RoomCard({ room, showMeter, onEdit }) {
  const status = ROOM_STATUS[room.status];

  return (
    <button
      type="button"
      onClick={onEdit}
      aria-label={`${room.name}, ${status.label}. Edit room`}
      className={`group relative flex w-full flex-col overflow-hidden rounded-2xl p-4 pl-5 text-left shadow-sm ring-1 transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-600 ${status.card}`}
    >
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1.5 ${status.bar}`} />

      {/* name + status */}
      <div className="flex items-center gap-3">
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${status.soft}`}>
          <DoorOpen size={20} aria-hidden="true" />
        </span>
        <h3 className="min-w-0 flex-1 truncate text-base font-extrabold text-navy-900">
          {room.name}
        </h3>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${status.pill}`}>
          {status.label}
        </span>
      </div>

      {/* who lives here */}
      <div className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-slate-200 bg-white/70 px-3 py-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-400">
          <UserRound size={16} aria-hidden="true" />
        </span>
        <div className="min-w-0 text-sm leading-tight">
          <p className="font-bold text-slate-700">
            {room.status === 'vacant' ? 'No tenant' : 'Tenant details'}
          </p>
          <p className="text-xs text-slate-500">
            {room.status === 'vacant' ? 'Ready for a new family' : 'Shown here after move-in'}
          </p>
        </div>
      </div>

      {/* money + meter */}
      <div className="mt-3 flex items-end justify-between gap-3">
        <p className="leading-none">
          <span className="text-2xl font-black text-navy-900">{formatRupees(room.defaultRent)}</span>
          <span className="text-xs font-semibold text-slate-500"> /month</span>
        </p>
        <span className="flex items-center gap-1 text-xs font-bold text-brand-700 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100">
          <Pencil size={12} aria-hidden="true" />
          Edit
        </span>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-semibold text-slate-600">
        <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 ring-1 ring-slate-200">
          <ShieldCheck size={12} className="text-slate-400" aria-hidden="true" />
          Deposit {room.defaultDeposit ? formatRupees(room.defaultDeposit) : '—'}
        </span>
        {showMeter && (
          <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 ring-1 ring-slate-200">
            <Gauge size={12} className="text-slate-400" aria-hidden="true" />
            Meter {room.meterNumber || '—'}
          </span>
        )}
      </div>
    </button>
  );
}
