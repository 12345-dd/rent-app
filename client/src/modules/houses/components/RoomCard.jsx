import { Gauge, Pencil, ShieldCheck } from 'lucide-react';
import { formatRupees } from '../../../shared/utils/money';
import { ROOM_STATUS } from '../constants';

/** One room in the grid, coloured by status. Tapping it opens the edit form. */
export function RoomCard({ room, showMeter, onEdit }) {
  const status = ROOM_STATUS[room.status];
  return (
    <button
      type="button"
      onClick={onEdit}
      className={`group relative flex w-full flex-col overflow-hidden rounded-2xl p-4 text-left shadow-sm ring-1 transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-600 ${status.card}`}
    >
      <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 ${status.bar}`} />

      <div className="flex items-start justify-between gap-2">
        <h3 className="truncate text-base font-extrabold text-navy-900">{room.name}</h3>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${status.pill}`}>
          {status.label}
        </span>
      </div>

      <p className="mt-3">
        <span className="text-xl font-black text-navy-900">{formatRupees(room.defaultRent)}</span>
        <span className="text-xs font-semibold text-slate-500"> / month</span>
      </p>

      <div className="mt-2 space-y-1 text-xs text-slate-600">
        <p className="flex items-center gap-1.5">
          <ShieldCheck size={14} className="text-slate-400" aria-hidden="true" />
          Deposit {room.defaultDeposit ? formatRupees(room.defaultDeposit) : '—'}
        </p>
        {showMeter && (
          <p className="flex items-center gap-1.5">
            <Gauge size={14} className="text-slate-400" aria-hidden="true" />
            Meter {room.meterNumber || '—'}
          </p>
        )}
      </div>

      <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand-700 opacity-80 group-hover:opacity-100">
        <Pencil size={12} aria-hidden="true" />
        Edit
      </span>
    </button>
  );
}
