import { ArrowLeft, DoorOpen, MapPin, Pencil, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { formatRupees } from '../../../shared/utils/money';
import { DeleteHouseDialog } from '../components/DeleteHouseDialog';
import { HouseFormDialog } from '../components/HouseFormDialog';
import { RoomCard } from '../components/RoomCard';
import { RoomFormDialog } from '../components/RoomFormDialog';
import {
  ELECTRICITY_OPTIONS,
  floorBadge,
  floorLabel,
  MAX_FLOOR,
  PROPERTY_OPTIONS,
  ROOM_STATUS,
  STATUS_ORDER,
} from '../constants';
import { useHouse, useRooms } from '../queries';

export function HouseDetailPage() {
  const { houseId } = useParams();
  const navigate = useNavigate();
  const houseQuery = useHouse(houseId);
  const roomsQuery = useRooms(houseId);

  const [editingHouse, setEditingHouse] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // null = closed, {} = add a room, { floor } = add on that floor, { room } = edit that room
  const [roomDialog, setRoomDialog] = useState(null);

  const house = houseQuery.data;
  const rooms = roomsQuery.data ?? [];

  if (houseQuery.isPending) {
    return <div className="h-56 animate-pulse rounded-2xl bg-navy-900/10" />;
  }
  if (houseQuery.error) {
    return (
      <section className="space-y-4">
        <BackLink />
        <ErrorBox error={houseQuery.error} />
      </section>
    );
  }

  const isFlat = house.type === 'flat';
  const showMeter = house.electricityType === 'submeter';
  // Shared-meter houses: mark rooms that have their own separate meter.
  const showOwnMeter = house.electricityType === 'shared';
  // A flat has exactly one unit (created with it).
  const flatUnit = isFlat ? rooms[0] : undefined;

  return (
    <section className="space-y-6">
      <BackLink />

      <HouseHeader
        house={house}
        flatUnit={flatUnit}
        onEdit={() => setEditingHouse(true)}
        onDelete={() => setDeleting(true)}
      />

      <ErrorBox error={roomsQuery.error} />

      {roomsQuery.isPending && (
        <div className="h-48 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200/70" />
      )}

      {isFlat && flatUnit && (
        <div>
          <h2 className="mb-3 text-lg font-extrabold text-navy-900">The flat</h2>
          <div className="max-w-md">
            <RoomCard
              room={flatUnit}
              houseId={house._id}
              showMeter={showMeter}
              showOwnMeter={showOwnMeter}
              onEdit={() => setRoomDialog({ room: flatUnit })}
            />
          </div>
        </div>
      )}

      {!isFlat && !roomsQuery.isPending && (
        <BuildingView
          house={house}
          rooms={rooms}
          showMeter={showMeter}
              showOwnMeter={showOwnMeter}
          onAddRoom={(floor) => setRoomDialog(floor === undefined ? {} : { floor })}
          onEditRoom={(room) => setRoomDialog({ room })}
        />
      )}

      <HouseFormDialog open={editingHouse} onClose={() => setEditingHouse(false)} house={house} />
      <DeleteHouseDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        house={house}
        onDeleted={() => navigate('/houses', { replace: true })}
      />
      {roomDialog && (
        <RoomFormDialog
          open
          onClose={() => setRoomDialog(null)}
          house={house}
          room={roomDialog.room}
          suggestedName={`Room ${rooms.length + 1}`}
          suggestedFloor={roomDialog.floor ?? nextFloor(rooms)}
        />
      )}
    </section>
  );
}

/** Row house: one band per floor, top floor first, like the building from outside. */
function BuildingView({ house, rooms, showMeter, showOwnMeter, onAddRoom, onEditRoom }) {
  const floors = groupByFloor(rooms).reverse();

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold text-navy-900">
          Rooms <span className="text-slate-400">({house.roomCounts.total})</span>
        </h2>
        {rooms.length > 0 && (
          <Button size="sm" onClick={() => onAddRoom()}>
            <Plus size={18} aria-hidden="true" />
            Add room
          </Button>
        )}
      </div>

      {rooms.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-navy-900 text-amber-300 shadow-lg shadow-navy-900/20">
            <DoorOpen size={26} aria-hidden="true" />
          </span>
          <h3 className="mt-4 text-lg font-extrabold text-navy-900">No rooms yet</h3>
          <p className="mt-1 text-slate-500">Add each room with its floor and usual rent.</p>
          <Button size="lg" className="mt-5" onClick={() => onAddRoom()}>
            <Plus size={20} aria-hidden="true" />
            Add the first room
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
          {floors.map(({ floor, rooms: floorRooms }) => (
            <div
              key={floor}
              className="grid border-b border-dashed border-slate-200 last:border-b-0 md:grid-cols-[11rem_1fr]"
            >
              {/* floor label */}
              <div className="flex items-center gap-3 bg-slate-50/80 px-4 py-3 md:flex-col md:items-start md:justify-center md:border-r md:border-slate-100 md:px-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-navy-900 text-lg font-black text-amber-300 shadow-sm">
                  {floorBadge(floor)}
                </span>
                <div>
                  <p className="font-extrabold text-navy-900">{floorLabel(floor)}</p>
                  <p className="text-xs font-medium text-slate-500">
                    {floorRooms.length} room{floorRooms.length === 1 ? '' : 's'}
                  </p>
                </div>
              </div>

              {/* rooms on this floor */}
              <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3 p-3 sm:p-4">
                {floorRooms.map((room) => (
                  <RoomCard
                    key={room._id}
                    room={room}
                    houseId={house._id}
                    showMeter={showMeter}
              showOwnMeter={showOwnMeter}
                    onEdit={() => onEditRoom(room)}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => onAddRoom(floor)}
                  className="flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-slate-200 p-4 text-sm font-bold text-slate-400 transition hover:border-navy-900 hover:bg-slate-50 hover:text-navy-900 focus-visible:outline-2 focus-visible:outline-brand-600"
                >
                  <Plus size={20} aria-hidden="true" />
                  Add room on {floorLabel(floor).toLowerCase()}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Navy banner: name, address, type + electricity, edit/delete and stats. */
function HouseHeader({ house, flatUnit, onEdit, onDelete }) {
  const electricity = ELECTRICITY_OPTIONS.find((o) => o.value === house.electricityType);
  const property = PROPERTY_OPTIONS.find((o) => o.value === house.type);
  const counts = house.roomCounts;

  return (
    <header className="relative isolate overflow-hidden rounded-2xl bg-linear-to-br from-navy-800 via-navy-900 to-navy-950 p-5 text-white shadow-xl shadow-navy-900/20 sm:p-7">
      <div aria-hidden="true" className="absolute -top-20 -right-16 -z-10 size-72 rounded-full bg-white/[0.04]" />
      <div aria-hidden="true" className="absolute -bottom-24 left-1/3 -z-10 size-72 rounded-full bg-brand-500/20 blur-3xl" />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{house.name}</h1>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-300">
            <MapPin size={15} className="shrink-0" aria-hidden="true" />
            {house.address || 'No address added'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Chip icon={property.icon}>{property.label}</Chip>
            <Chip icon={electricity.icon}>
              {electricity.label}
              {house.electricityType !== 'none' && house.ratePerUnit > 0 && ` · ${formatRupees(house.ratePerUnit)} per unit`}
              {house.electricityType === 'shared' && house.ratePerUnit > 0 && ' (main meter)'}
            </Chip>
            {house.electricityType !== 'none' && !(house.ratePerUnit > 0) && (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 rounded-full bg-red-500 px-3 py-1 text-sm font-bold text-white hover:bg-red-600"
              >
                <TriangleAlert size={15} aria-hidden="true" />
                Rate per unit missing: tap to add
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-white/10 px-3.5 text-sm font-bold ring-1 ring-white/20 transition hover:bg-white/20"
          >
            <Pencil size={16} aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3.5 text-sm font-bold text-red-300 transition hover:bg-red-500/15 hover:text-red-200"
          >
            <Trash2 size={16} aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {flatUnit ? (
          <>
            <Stat
              label="Status"
              value={ROOM_STATUS[flatUnit.status].label}
              dot={ROOM_STATUS[flatUnit.status].dot}
            />
            <Stat label="Rent" value={formatRupees(flatUnit.currentTenancy?.rent ?? flatUnit.defaultRent)} />
            <Stat
              label="Deposit"
              value={flatUnit.defaultDeposit ? formatRupees(flatUnit.defaultDeposit) : '—'}
            />
          </>
        ) : (
          <>
            <Stat label="Rooms" value={counts.total} />
            {STATUS_ORDER.map((status) => (
              <Stat
                key={status}
                label={ROOM_STATUS[status].label}
                value={counts[status]}
                dot={ROOM_STATUS[status].dot}
              />
            ))}
          </>
        )}
      </dl>
    </header>
  );
}

function Chip({ icon: Icon, children }) {
  return (
    <p className="inline-flex items-center gap-2 rounded-full bg-white/10 py-1 pr-3 pl-1 text-xs font-semibold ring-1 ring-white/15">
      <span className="grid size-6 place-items-center rounded-full bg-amber-400 text-navy-900">
        <Icon size={13} aria-hidden="true" />
      </span>
      {children}
    </p>
  );
}

function Stat({ label, value, dot }) {
  return (
    <div className="rounded-xl bg-white/[0.07] px-4 py-3 ring-1 ring-white/10">
      <dt className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
        {dot && <span className={`size-2 rounded-full ${dot}`} aria-hidden="true" />}
        {label}
      </dt>
      <dd className="mt-0.5 truncate text-2xl font-black">{value}</dd>
    </div>
  );
}

/** Rooms arrive sorted by floor; this splits them into [{ floor, rooms }]. */
function groupByFloor(rooms) {
  const groups = [];
  for (const room of rooms) {
    const last = groups.at(-1);
    if (last?.floor === room.floor) last.rooms.push(room);
    else groups.push({ floor: room.floor, rooms: [room] });
  }
  return groups;
}

/**
 * Floor offered for a new room: the next floor up when every floor so far has
 * one room (a room per floor, like many houses), otherwise the top floor.
 */
function nextFloor(rooms) {
  if (!rooms.length) return 0;
  const top = Math.max(...rooms.map((r) => r.floor));
  const onePerFloor = new Set(rooms.map((r) => r.floor)).size === rooms.length;
  return onePerFloor ? Math.min(top + 1, MAX_FLOOR) : top;
}

function BackLink() {
  return (
    <Link
      to="/houses"
      className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-navy-900"
    >
      <ArrowLeft size={16} aria-hidden="true" />
      All houses
    </Link>
  );
}
