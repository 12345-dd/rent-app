import { ROOM_STATUS, STATUS_ORDER } from '../constants';

/** Thin bar split into green / orange / grey by how many rooms are in each state. */
export function OccupancyBar({ counts, className = '' }) {
  if (!counts.total) {
    return <div className={`h-2 rounded-full bg-slate-100 ${className}`} aria-hidden="true" />;
  }
  return (
    <div className={`flex h-2 gap-0.5 overflow-hidden rounded-full ${className}`} aria-hidden="true">
      {STATUS_ORDER.map((status) =>
        counts[status] ? (
          <span
            key={status}
            className={ROOM_STATUS[status].bar}
            // grow from 0 width in proportion to the count
            style={{ flex: `${counts[status]} 1 0%` }}
          />
        ) : null,
      )}
    </div>
  );
}

/** "3 occupied · 1 on notice · 1 vacant" with coloured dots. */
export function StatusCounts({ counts, className = '' }) {
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-slate-600 ${className}`}>
      {STATUS_ORDER.map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <span className={`size-2 rounded-full ${ROOM_STATUS[status].dot}`} aria-hidden="true" />
          {counts[status]} {ROOM_STATUS[status].label.toLowerCase()}
        </li>
      ))}
    </ul>
  );
}
