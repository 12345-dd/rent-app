import { Banknote, CalendarDays, Plus, Search, Smartphone, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Modal } from '../../../shared/ui/Modal';
import { TextField } from '../../../shared/ui/TextField';
import { currentMonth, formatDay } from '../../../shared/utils/date';
import { formatRupees } from '../../../shared/utils/money';
import { useDeletePayment, usePayments, useRentStatus } from '../queries';
import { FamilyPaymentsCard } from '../components/FamilyPaymentsCard';
import { RecordPaymentDialog } from '../components/RecordPaymentDialog';

/**
 * Money received: the month's totals (cash and UPI) at the top, then one card
 * per family living here with everything they paid. The month is kept in
 * the URL (?month=2026-12).
 */
export function PaymentsPage() {
  const [params, setParams] = useSearchParams();
  const thisMonth = currentMonth();
  const month = params.get('month') || thisMonth;
  const { data, error } = usePayments(month);
  const families = useRentStatus();
  // true = choose the family in the form; a family row = record for that family.
  const [recording, setRecording] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const shownFamilies = (families.data ?? []).filter(
    (row) =>
      !query || [row.tenant.name, row.room.name, row.house.name].some((text) => text.toLowerCase().includes(query)),
  );

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black text-navy-900">Payments</h1>
          <p className="mt-1 text-slate-500">Money received this month, and every payment by each family.</p>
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

      <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
        <div>
          <h2 className="text-xl font-extrabold text-navy-900">Families</h2>
          <p className="text-sm text-slate-500">Every payment each family has made. Those who owe are first.</p>
        </div>
        {(families.data?.length ?? 0) > 3 && (
          <label className="relative w-full sm:w-72">
            <span className="sr-only">Search families</span>
            <Search size={18} aria-hidden="true" className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, room or house"
              className="min-h-12 w-full rounded-xl bg-white pr-4 pl-11 text-sm shadow-sm ring-1 ring-slate-200 focus:ring-2 focus:ring-brand-600 focus:outline-none"
            />
          </label>
        )}
      </div>

      {families.isPending && <div className="h-64 animate-pulse rounded-2xl bg-navy-900/10" />}
      {families.data?.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center text-slate-500">
          No families living in the houses yet.
        </div>
      )}
      {families.data?.length > 0 && shownFamilies.length === 0 && (
        <p className="text-center text-sm text-slate-500">No family matches “{search.trim()}”.</p>
      )}
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {shownFamilies.map((family) => (
          <FamilyPaymentsCard
            key={family.tenancy}
            family={family}
            onRecord={() => setRecording(family)}
            onDelete={(payment) => setDeleting({ payment, name: family.tenant.name })}
          />
        ))}
      </div>

      {recording === true && (
        <RecordPaymentDialog open onClose={() => setRecording(null)} families={families.data ?? []} />
      )}
      {recording && recording !== true && (
        <RecordPaymentDialog
          open
          onClose={() => setRecording(null)}
          tenancyId={recording.tenancy}
          owes={recording.balance}
          familyName={recording.tenant.name}
        />
      )}
      {deleting && <DeletePayment payment={deleting.payment} name={deleting.name} onClose={() => setDeleting(null)} />}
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

function DeletePayment({ payment, name, onClose }) {
  const remove = useDeletePayment();
  return (
    <Modal open onClose={onClose} title="Delete this payment?">
      <div className="space-y-4">
        <ErrorBox error={remove.error} />
        <p className="text-slate-700">
          The payment of <span className="font-bold">{formatRupees(payment.amount)}</span> by{' '}
          {name} on {formatDay(payment.paidOn)} will be deleted, and they will owe that amount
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
