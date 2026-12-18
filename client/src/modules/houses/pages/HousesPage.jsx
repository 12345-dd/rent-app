import { Building2, Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { HouseCard } from '../components/HouseCard';
import { HouseFormDialog } from '../components/HouseFormDialog';
import { useHouses } from '../queries';

export function HousesPage() {
  const { data: houses, isPending, error, refetch } = useHouses();
  const [adding, setAdding] = useState(false);
  const navigate = useNavigate();

  const totals = (houses ?? []).reduce(
    (sum, h) => ({ rooms: sum.rooms + h.roomCounts.total, occupied: sum.occupied + h.roomCounts.occupied }),
    { rooms: 0, occupied: 0 },
  );

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-black text-navy-900">Your houses</h1>
          {houses?.length > 0 && (
            <p className="mt-1 text-sm font-medium text-slate-500">
              {houses.length} house{houses.length === 1 ? '' : 's'} · {totals.rooms} rooms ·{' '}
              {totals.occupied} occupied
            </p>
          )}
        </div>
        {houses?.length > 0 && (
          <Button onClick={() => setAdding(true)}>
            <Plus size={20} aria-hidden="true" />
            Add house or flat
          </Button>
        )}
      </header>

      {isPending && <HouseGridSkeleton />}

      {error && (
        <ErrorBox
          error={error}
          action={
            <button type="button" onClick={() => refetch()} className="font-bold underline">
              Try again
            </button>
          }
        />
      )}

      {houses?.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-navy-900 text-amber-300 shadow-lg shadow-navy-900/20">
            <Building2 size={30} aria-hidden="true" />
          </span>
          <h2 className="mt-5 text-xl font-extrabold text-navy-900">No houses yet</h2>
          <p className="mx-auto mt-1 max-w-sm text-slate-500">
            Add a row house (with its rooms) or a flat.
          </p>
          <Button size="lg" className="mt-6" onClick={() => setAdding(true)}>
            <Plus size={20} aria-hidden="true" />
            Add your first house or flat
          </Button>
        </div>
      )}

      {houses?.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {houses.map((house) => (
            <HouseCard key={house._id} house={house} />
          ))}
        </div>
      )}

      <HouseFormDialog
        open={adding}
        onClose={() => setAdding(false)}
        // Go straight to the new house so its rooms can be added.
        onSaved={(house) => navigate(`/houses/${house._id}`)}
      />
    </section>
  );
}

function HouseGridSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" aria-label="Loading houses">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-48 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200/70" />
      ))}
    </div>
  );
}
