import { ChevronRight, DoorOpen, Gauge, Pencil, ShieldCheck, TriangleAlert, UserPlus, UserRound } from 'lucide-react';
import { Link } from 'react-router';
import { formatDay } from '../../../shared/utils/date';
import { initials } from '../../../shared/utils/initials';
import { formatRupees } from '../../../shared/utils/money';
import { formatPhone } from '../../../shared/utils/phone';
import { ROOM_STATUS } from '../constants';

/**
 * One room, coloured by status (green occupied, orange notice, grey vacant).
 * The middle panel answers "who lives here": the family (tap to open their
 * page), or a "Move in" button when the room is free.
 */
export function RoomCard({ room, houseId, showMeter, showOwnMeter, onEdit }) {
  const status = ROOM_STATUS[room.status];
  const tenancy = room.currentTenancy;
  const tenant = tenancy?.tenant;

  return (
    <article
      className={`relative flex w-full flex-col overflow-hidden rounded-2xl p-4 pl-5 shadow-sm ring-1 transition hover:shadow-md ${status.card}`}
    >
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1.5 ${status.bar}`} />

      {/* name + status + edit */}
      <div className="flex items-center gap-3">
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${status.soft}`}>
          <DoorOpen size={20} aria-hidden="true" />
        </span>
        <h3 className="min-w-0 flex-1 truncate text-base font-extrabold text-navy-900">{room.name}</h3>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${status.pill}`}>
          {status.label}
        </span>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${room.name}`}
          title="Edit room"
          className="-mr-1.5 grid size-9 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-white hover:text-navy-900 focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          <Pencil size={16} aria-hidden="true" />
        </button>
      </div>

      {/* who lives here */}
      {tenant ? (
        <Link
          to={`/tenants/${tenancy._id}`}
          className="group mt-3 flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 ring-1 ring-slate-200 transition hover:ring-navy-900 focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-navy-900 text-xs font-black text-amber-300">
            {initials(tenant.name)}
          </span>
          <div className="min-w-0 flex-1 text-sm leading-tight">
            <p className="truncate font-bold text-slate-900">{tenant.name}</p>
            <p className="truncate text-xs text-slate-500">
              {formatPhone(tenant.phone)} · {tenant.members.length + 1}{' '}
              {tenant.members.length ? 'people' : 'person'} · since {formatDay(tenancy.startDate, 'MMM YYYY')}
            </p>
          </div>
          <ChevronRight size={18} className="shrink-0 text-slate-300 transition group-hover:text-navy-900" aria-hidden="true" />
        </Link>
      ) : (
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-slate-200 bg-white/70 px-3 py-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-400">
            <UserRound size={16} aria-hidden="true" />
          </span>
          <div className="min-w-0 text-sm leading-tight">
            <p className="font-bold text-slate-700">No tenant</p>
            <p className="text-xs text-slate-500">Ready for a new family</p>
          </div>
        </div>
      )}

      {/* money + meter */}
      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-3 gap-y-1.5">
        <p className="leading-none">
          <span className="text-2xl font-black text-navy-900">{formatRupees(tenancy?.rent ?? room.defaultRent)}</span>
          <span className="text-xs font-semibold text-slate-500">{tenancy ? ' /month' : ' usual rent'}</span>
        </p>
        <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 ring-1 ring-slate-200">
            <ShieldCheck size={12} className="text-slate-400" aria-hidden="true" />
            Deposit {room.defaultDeposit ? formatRupees(room.defaultDeposit) : '—'}
          </span>
          {showOwnMeter && room.ownMeter && room.ratePerUnit > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 ring-1 ring-slate-200">
              <Gauge size={12} className="text-slate-400" aria-hidden="true" />
              Own meter · {formatRupees(room.ratePerUnit)}/unit
            </span>
          )}
          {/* Billing refuses an own-meter room with no rate, so say so before billing day. */}
          {showOwnMeter && room.ownMeter && !(room.ratePerUnit > 0) && (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-red-700 ring-1 ring-red-300 hover:bg-red-100"
            >
              <TriangleAlert size={12} aria-hidden="true" />
              Own meter · rate per unit missing
            </button>
          )}
          {showMeter && (
            <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 ring-1 ring-slate-200">
              <Gauge size={12} className="text-slate-400" aria-hidden="true" />
              Meter {room.meterNumber || '—'}
            </span>
          )}
        </div>
      </div>

      {room.status === 'vacant' && (
        <Link
          to={`/houses/${houseId}/rooms/${room._id}/move-in`}
          className="mt-3 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 font-bold text-white shadow-md shadow-brand-600/25 transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          <UserPlus size={18} aria-hidden="true" />
          Move in a family
        </Link>
      )}
    </article>
  );
}
