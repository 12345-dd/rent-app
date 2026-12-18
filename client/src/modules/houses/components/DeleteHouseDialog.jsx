import { Trash2 } from 'lucide-react';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Modal } from '../../../shared/ui/Modal';
import { useDeleteHouse } from '../queries';

/**
 * Asks before deleting a house and all its rooms. If anyone still lives there
 * it explains why it can't be deleted instead (the server refuses too; this
 * just saves a pointless click).
 */
export function DeleteHouseDialog({ open, onClose, house, onDeleted }) {
  const remove = useDeleteHouse();
  const { total, occupied, notice } = house.roomCounts;
  const withTenants = occupied + notice;
  const isFlat = house.type === 'flat';

  const close = () => {
    remove.reset();
    onClose();
  };

  if (withTenants > 0) {
    return (
      <Modal open={open} onClose={close} title={`Can't delete ${house.name} yet`}>
        <p className="text-slate-600">
          {isFlat
            ? 'A family still lives in this flat. Move them out first, then you can delete it.'
            : `${withTenants} room${withTenants === 1 ? ' still has' : 's still have'} tenants. Move them out first, then you can delete the house.`}
        </p>
        <div className="mt-6 flex justify-end">
          <Button variant="secondary" onClick={close}>
            OK
          </Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open={open} onClose={close} title={`Delete ${house.name}?`}>
      <ErrorBox error={remove.error} className="mb-4" />
      <p className="text-slate-600">
        {total > 0 && !isFlat
          ? `This also deletes its ${total} room${total === 1 ? '' : 's'}. This cannot be undone.`
          : 'This cannot be undone.'}
      </p>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={close}>
          Cancel
        </Button>
        <Button
          variant="danger"
          loading={remove.isPending}
          onClick={() => remove.mutate(house._id, { onSuccess: onDeleted })}
        >
          <Trash2 size={18} aria-hidden="true" />
          Delete house
        </Button>
      </div>
    </Modal>
  );
}
