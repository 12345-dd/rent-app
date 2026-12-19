import { Banknote, CalendarDays, Plus, Smartphone, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Modal } from '../../../shared/ui/Modal';
import { TextField } from '../../../shared/ui/TextField';
import { currentMonth, formatDay, formatMonth } from '../../../shared/utils/date';
import { formatRupees } from '../../../shared/utils/money';
import { MODE_LABEL } from '../constants';
import { useDeletePayment, usePayments, useRentStatus } from '../queries';
import { RecordPaymentDialog } from '../components/RecordPaymentDialog';

/**
 * Money received in a month (by payment date), with the total in cash and
 * UPI, and a "Record payment" button for any family. The month is kept in
 * the URL (?month=2026-12).
 */
export function PaymentsPage() {
  const [params, setParams] = useSearchParams();
  const thisMonth = currentMonth();
  const month = params.get('month') || thisMonth;
  const { data, isPending, error } = usePayments(month);
  const families = useRentStatus();
  const [recording, setRecording] = useState(false);
  const [deleting, setDeleting] = useState(null);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black text-navy-900">Payments</h1>
          <p className="mt-1 text-slate-500">Rent and bills paid by each family.</p>
        </div>
        <Button variant="accent" onClick={() => setRecording(true)} disabled={!families.data?.length}>
          <Plus size={20} aria-hidden="true" />
          Record payment
        </Button>
      </div>

      <div className="grid gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:grid-cols-[14rem_1fr] sm:p-5">
        <TextField
          label="Month"
          type="month"
          icon={CalendarDays}
          max={thisMonth}
          value={month}
          onChange={(e) => e.target.value && setParams({ month: e.target.value }, { replace: true })}
        />
        {data && (
          <div className="grid grid-cols-3 gap-2 self-end">
            <Total label="Received" value={data.total} strong />
            <Total label="Cash" value={data.byMode.cash} icon={Banknote} />
            <Total label="UPI" value={data.byMode.upi} icon={Smartphone} />
          </div>
        )}
      </div>

      <ErrorBox error={error ?? families.error} />
      {isPending && <div className="h-40 animate-pulse rounded-2xl bg-navy-900/10" />}

      {data && data.payments.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center text-slate-500">
          No payments recorded in {formatMonth(month)}.
        </div>
      )}

      {data && data.payments.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-2xl bg-white px-4 shadow-sm ring-1 ring-slate-200/70 sm:px-5">
          {data.payments.map((payment) => (
            <li key={payment._id} className="flex items-start gap-3 py-3 text-sm">
              <div className="w-14 shrink-0 text-center">
                <p className="text-lg leading-none font-black text-navy-900">{formatDay(payment.paidOn, 'D')}</p>
                <p className="text-xs text-slate-500">{formatDay(payment.paidOn, 'MMM')}</p>
              </div>
              <div className="min-w-0 flex-1">
                <Link to={`/tenants/${payment.tenancy?._id}`} className="font-bold text-navy-900 hover:underline">
                  {payment.tenancy?.tenant?.name ?? '—'}
                </Link>
                <p className="text-slate-500">
                  {payment.tenancy?.room?.name} · {payment.house?.name} · {MODE_LABEL[payment.mode]}
                  {payment.receivedBy?.name && ` · received by ${payment.receivedBy.name}`}
                </p>
                {payment.note && <p className="text-slate-500 italic">{payment.note}</p>}
              </div>
              <p className="shrink-0 font-extrabold text-emerald-700">{formatRupees(payment.amount)}</p>
              <button
                type="button"
                onClick={() => setDeleting(payment)}
                aria-label={`Delete payment of ${formatRupees(payment.amount)}`}
                className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {recording && <RecordPaymentDialog open onClose={() => setRecording(false)} families={families.data ?? []} />}
      {deleting && <DeletePayment payment={deleting} onClose={() => setDeleting(null)} />}
    </section>
  );
}

function Total({ label, value, icon: Icon, strong }) {
  return (
    <div className={`rounded-xl px-3 py-2 ring-1 ${strong ? 'bg-navy-900 text-white ring-navy-900' : 'bg-slate-50 ring-slate-200'}`}>
      <p className={`flex items-center gap-1 text-xs ${strong ? 'text-slate-300' : 'text-slate-500'}`}>
        {Icon && <Icon size={13} aria-hidden="true" />}
        {label}
      </p>
      <p className="truncate font-extrabold">{formatRupees(value)}</p>
    </div>
  );
}

function DeletePayment({ payment, onClose }) {
  const remove = useDeletePayment();
  return (
    <Modal open onClose={onClose} title="Delete this payment?">
      <div className="space-y-4">
        <ErrorBox error={remove.error} />
        <p className="text-slate-700">
          The payment of <span className="font-bold">{formatRupees(payment.amount)}</span> by{' '}
          {payment.tenancy?.tenant?.name} on {formatDay(payment.paidOn)} will be deleted, and they will owe that amount
          again. Only do this if it was entered by mistake.
        </p>
        <div className="flex gap-3 border-t border-slate-100 pt-4">
          <Button variant="secondary" onClick={onClose} disabled={remove.isPending}>
            Cancel
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            loading={remove.isPending}
            onClick={() => remove.mutate(payment._id, { onSuccess: onClose })}
          >
            <Trash2 size={18} aria-hidden="true" />
            Delete payment
          </Button>
        </div>
      </div>
    </Modal>
  );
}
