import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarDays, CalendarX2, Undo2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Modal } from '../../../shared/ui/Modal';
import { TextField } from '../../../shared/ui/TextField';
import { addDaysISO, formatDay, todayISO } from '../../../shared/utils/date';
import { useCancelNotice, useGiveNotice } from '../queries';
import { noticeDefaults, noticeFormSchema } from '../schemas';
import { useConfirm } from '../../../shared/ui/confirm/ConfirmContext';

/**
 * Record a notice (the family said they will leave), or change its dates.
 * The last day fills in as notice date + notice period, and can be changed.
 */
export function NoticeDialog({ open, onClose, tenancy }) {
  const changing = tenancy.status === 'notice';
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={changing ? 'Change the notice' : 'Give notice'}
      description={`${tenancy.tenant.name} · ${tenancy.room.name}, ${tenancy.house.name}`}
    >
      <NoticeForm tenancy={tenancy} changing={changing} onClose={onClose} />
    </Modal>
  );
}

function NoticeForm({ tenancy, changing, onClose }) {
  const notice = useGiveNotice(tenancy._id);
  const confirm = useConfirm();
  const period = tenancy.noticePeriodDays;
  const {
    register,
    handleSubmit,
    setValue,
    getFieldState,
    formState: { errors },
  } = useForm({ resolver: zodResolver(noticeFormSchema), defaultValues: noticeDefaults(tenancy) });

  // A new notice date moves the last day with it, unless the last day was typed in.
  const noticeDateField = register('noticeDate', {
    onChange: (event) => {
      if (event.target.value && !getFieldState('lastDate').isDirty) {
        setValue('lastDate', addDaysISO(event.target.value, period));
      }
    },
  });

  const onSubmit = async (data) => {
    const sure = await confirm({
      title: changing ? 'Save the new notice dates?' : 'Save this notice?',
      message: `${tenancy.tenant.name} will be shown as leaving on ${formatDay(data.lastDate)}.`,
      confirmLabel: 'Yes, save notice',
    });
    if (sure) notice.mutate(data, { onSuccess: onClose });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <ErrorBox error={notice.error} />
      <p className="text-sm text-slate-600">
        The room shows <span className="font-bold text-orange-600">On notice</span> until they move out. Their last
        rent month is charged at move-out, by the days they stay.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Notice given on"
          type="date"
          icon={CalendarDays}
          max={todayISO()}
          error={errors.noticeDate?.message}
          {...noticeDateField}
        />
        <TextField
          label="Last day"
          type="date"
          icon={CalendarX2}
          hint={period ? `${period} days' notice. Change it if they leave on another day.` : 'No notice period agreed.'}
          error={errors.lastDate?.message}
          {...register('lastDate')}
        />
      </div>
      <div className="flex gap-3 border-t border-slate-100 pt-4">
        <Button variant="secondary" onClick={onClose} disabled={notice.isPending}>
          Cancel
        </Button>
        <Button type="submit" variant="accent" className="flex-1" loading={notice.isPending}>
          {changing ? 'Save changes' : 'Save notice'}
        </Button>
      </div>
    </form>
  );
}

/** The family is staying after all: back to "Living here". */
export function CancelNoticeDialog({ open, onClose, tenancy }) {
  const cancel = useCancelNotice(tenancy._id);
  return (
    <Modal open={open} onClose={onClose} title="Cancel the notice?">
      <div className="space-y-4">
        <ErrorBox error={cancel.error} />
        <p className="text-slate-700">
          {tenancy.tenant.name} gave notice on {formatDay(tenancy.noticeDate)} to leave on{' '}
          {formatDay(tenancy.lastDate)}. If they are staying, cancel it: the room shows them as living here again and
          monthly bills continue as before.
        </p>
        <div className="flex gap-3 border-t border-slate-100 pt-4">
          <Button variant="secondary" onClick={onClose} disabled={cancel.isPending}>
            Keep notice
          </Button>
          <Button className="flex-1" loading={cancel.isPending} onClick={() => cancel.mutate(undefined, { onSuccess: onClose })}>
            <Undo2 size={18} aria-hidden="true" />
            They are staying
          </Button>
        </div>
      </div>
    </Modal>
  );
}
