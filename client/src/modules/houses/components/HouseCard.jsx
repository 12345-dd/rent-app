import { ChevronRight, MapPin } from 'lucide-react';
import { Link } from 'react-router';
import { formatRupees } from '../../../shared/utils/money';
import { ELECTRICITY_LABEL, PROPERTY_LABEL, ROOM_STATUS, STATUS_ORDER } from '../constants';
import { OccupancyBar, StatusCounts } from './OccupancyBar';

export function HouseCard({ house }) {
  const { roomCounts: counts } = house;
  const isFlat = house.type === 'flat';
  // A flat has one unit, so its status is whichever count is 1.
  const flatStatus = STATUS_ORDER.find((status) => counts[status] > 0) ?? 'vacant';
  return (
    <Link
      to={`/houses/${house._id}`}
      className="group flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5 focus-visible:outline-2 focus-visible:outline-brand-600"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-extrabold tracking-wider text-amber-600 uppercase">
            {PROPERTY_LABEL[house.type]}
          </p>
          <h2 className="truncate text-lg font-extrabold text-navy-900">{house.name}</h2>
          <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-slate-500">
            <MapPin size={14} className="shrink-0" aria-hidden="true" />
            {house.address || 'No address added'}
          </p>
        </div>
        <ChevronRight
          size={20}
          className="mt-1 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-navy-900"
          aria-hidden="true"
        />
      </div>

      <div className="mt-4 flex items-end justify-between">
        {isFlat ? (
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${ROOM_STATUS[flatStatus].pill}`}
          >
            {ROOM_STATUS[flatStatus].label}
          </span>
        ) : (
          <p>
            <span className="text-3xl font-black text-navy-900">{counts.total}</span>{' '}
            <span className="text-sm font-semibold text-slate-500">
              room{counts.total === 1 ? '' : 's'}
            </span>
          </p>
        )}
        <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">
          {ELECTRICITY_LABEL[house.electricityType]}
          {house.electricityType !== 'none' && house.ratePerUnit > 0 && ` · ${formatRupees(house.ratePerUnit)}/unit`}
        </span>
      </div>

      <OccupancyBar counts={counts} className="mt-4" />
      {!isFlat && <StatusCounts counts={counts} className="mt-3" />}
    </Link>
  );
}
