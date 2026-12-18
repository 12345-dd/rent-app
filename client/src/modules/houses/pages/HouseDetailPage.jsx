import { ArrowLeft, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { formatRupees } from '../../../shared/utils/money';
import { DeleteHouseDialog } from '../components/DeleteHouseDialog';
import { HouseFormDialog } from '../components/HouseFormDialog';
import { StatusCounts } from '../components/OccupancyBar';
import { RoomCard } from '../components/RoomCard';
import { RoomFormDialog } from '../components/RoomFormDialog';
import { ELECTRICITY_OPTIONS } from '../constants';
import { useHouse, useRooms } from '../queries';

export function HouseDetailPage() {
  const { houseId } = useParams();
  const navigate = useNavigate();
  const houseQuery = useHouse(houseId);
  const roomsQuery = useRooms(houseId);

  const [editingHouse, setEditingHouse] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // null = closed, {} = add a room, { room } = edit that room
  const [roomDialog, setRoomDialog] = useState(null);

  const house = houseQuery.data;
  const rooms = roomsQuery.data ?? [];

  if (houseQuery.isPending) {
    return <div className="h-40 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200/70" />;
  }
  if (houseQuery.error) {
    return (
      <section className="space-y-4">
        <BackLink />
        <ErrorBox error={houseQuery.error} />
      </section>
    );
  }

  const electricity = ELECTRICITY_OPTIONS.find((o) => o.value === house.electricityType);
  const showMeter = house.electricityType === 'submeter';

  return (
    <section className="space-y-6">
      <BackLink />

      {/* house header */}
      <header className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-black text-navy-900">{house.name}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
              <MapPin size={15} className="shrink-0" aria-hidden="true" />
              {house.address || 'No address added'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setEditingHouse(true)}>
              <Pencil size={16} aria-hidden="true" />
              Edit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-red-600 hover:bg-red-50"
              onClick={() => setDeleting(true)}
            >
              <Trash2 size={16} aria-hidden="true" />
              Delete
            </Button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-slate-100 pt-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <span className="grid size-8 place-items-center rounded-lg bg-navy-900 text-amber-300">
              <electricity.icon size={16} aria-hidden="true" />
            </span>
            <span>
              {electricity.label}
              {showMeter && (
                <span className="text-slate-500"> · {formatRupees(house.ratePerUnit)} per unit</span>
              )}
              <span className="block text-xs font-medium text-slate-500">{electricity.description}</span>
            </span>
          </p>
          <StatusCounts counts={house.roomCounts} className="sm:ml-auto" />
        </div>
      </header>

      {/* rooms */}
      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-navy-900">
            Rooms <span className="text-slate-400">({house.roomCounts.total})</span>
          </h2>
          {rooms.length > 0 && (
            <Button size="sm" onClick={() => setRoomDialog({})}>
              <Plus size={18} aria-hidden="true" />
              Add room
            </Button>
          )}
        </div>

        <ErrorBox error={roomsQuery.error} className="mb-3" />

        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {roomsQuery.isPending &&
            [0, 1, 2].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200/70" />
            ))}

          {rooms.map((room) => (
            <RoomCard
              key={room._id}
              room={room}
              showMeter={showMeter}
              onEdit={() => setRoomDialog({ room })}
            />
          ))}

          {!roomsQuery.isPending && (
            <button
              type="button"
              onClick={() => setRoomDialog({})}
              className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-white/60 p-4 text-slate-500 transition hover:border-navy-900 hover:bg-white hover:text-navy-900 focus-visible:outline-2 focus-visible:outline-brand-600"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-slate-100">
                <Plus size={22} aria-hidden="true" />
              </span>
              <span className="font-bold">{rooms.length ? 'Add room' : 'Add the first room'}</span>
            </button>
          )}
        </div>
      </div>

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
        />
      )}
    </section>
  );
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
