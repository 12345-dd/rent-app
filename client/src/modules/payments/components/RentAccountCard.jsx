import { ArrowDownLeft, ArrowUpRight, CalendarClock, FileText, HandCoins, Landmark, Plus, Trash2, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Modal } from '../../../shared/ui/Modal';
import { formatDay } from '../../../shared/utils/date';
import { formatRupees } from '../../../shared/utils/money';
import { MODE_LABEL } from '../constants';
import { useDeletePayment, useLedger } from '../queries';
import { describeAccount, describeNextBill, TONE_CLASSES } from '../status';
import { RecordPaymentDialog } from './RecordPaymentDialog';

const SHOWN_AT_FIRST = 8;

/**
 * A family's rent account on their page: what they owe (worked out from old
 * dues + bills − payments), unpaid bills, the next bill, a "Record payment"
 * button and the statement.
 *
 * `settlement` (a family that moved out): read-only. What they owed at the
 * end was paid from the deposit, shown as the statement's last line.
 */
export function RentAccountCard({ tenancyId, familyName, canRecord = true, settlement = null }) {
  const { data: ledger, isPending, error } = useLedger(tenancyId);
  const [recording, setRecording] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [deleting, setDeleting] = useState(null);

  if (isPending) return <div className="h-48 animate-pulse rounded-2xl bg-navy-900/10" />;
  if (error) return <ErrorBox error={error} />;

  const settled = Boolean(settlement);
  const status = settled
    ? {
        tone: 'paid',
        headline: 'Settled at move-out',
        details: [
          settlement.refundAmount > 0
            ? `${formatRupees(settlement.refundAmount)} of the ${formatRupees(settlement.deposit)} deposit was refunded`
            : `The ${formatRupees(settlement.deposit)} deposit covered what they owed; nothing to refund`,
        ],
      }
    : describeAccount(ledger);
  const nextLine = settled ? null : describeNextBill(ledger.next);
  // Newest first: the settlement is the last thing that happened.
  const statement = settled
    ? [{ kind: 'settlement', _id: 'settlement', date: settlement.moveOutDate, change: -ledger.balance, balance: 0 }, ...ledger.statement]
    : ledger.statement;
  const rows = showAll ? statement : statement.slice(0, SHOWN_AT_FIRST);

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-navy-900">
          <span className="grid size-8 place-items-center rounded-lg bg-navy-900 text-amber-300">
            <Wallet size={16} aria-hidden="true" />
          </span>
          Rent account
        </h2>
        {canRecord && !settled && (
          <Button variant="accent" size="sm" onClick={() => setRecording(true)}>
            <Plus size={18} aria-hidden="true" />
            Record payment
          </Button>
        )}
      </div>

      <div className={`mt-4 rounded-xl p-4 ring-1 ${TONE_CLASSES[status.tone]}`}>
        <p className="text-2xl font-black">{status.headline}</p>
        {status.details.length > 0 && (
          <ul className="mt-1 space-y-0.5 text-sm">
            {status.details.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
        <Figure label="Total billed" value={formatRupees(ledger.totals.billed)} />
        <Figure label="Total paid" value={formatRupees(ledger.totals.paid)} />
        <Figure
          label={settled ? 'Paid from deposit' : ledger.balance < 0 ? 'Paid ahead' : 'Balance'}
          value={formatRupees(Math.abs(ledger.balance))}
          className="col-span-2 sm:col-span-1"
        />
      </dl>

      {nextLine && (
        <p className="mt-3 flex items-start gap-2 text-sm text-slate-600">
          <CalendarClock size={16} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
          {nextLine}
        </p>
      )}

      <h3 className="mt-5 mb-1 text-xs font-bold tracking-wider text-slate-400 uppercase">Statement</h3>
      {statement.length === 0 ? (
        <p className="py-3 text-sm text-slate-500">No bills or payments yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {rows.map((row) => (
            <StatementRow
              key={`${row.kind}-${row._id ?? 'opening'}`}
              row={row}
              settled={settled}
              onDelete={settled ? null : () => setDeleting(row)}
            />
          ))}
        </ul>
      )}
      {statement.length > SHOWN_AT_FIRST && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="mt-2 min-h-10 text-sm font-bold text-brand-700 hover:text-brand-800"
        >
          {showAll ? 'Show fewer' : `Show all ${statement.length}`}
        </button>
      )}

      {recording && (
        <RecordPaymentDialog
          open
          onClose={() => setRecording(false)}
          tenancyId={tenancyId}
          owes={ledger.balance}
          familyName={familyName}
        />
      )}
      {deleting && <DeletePaymentDialog payment={deleting} onClose={() => setDeleting(null)} />}
    </section>
  );
}

function Figure({ label, value, className = '' }) {
  return (
    <div className={`rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-slate-200/70 ${className}`}>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="font-extrabold text-navy-900">{value}</dd>
    </div>
  );
}

/**
 * One line of the statement: old dues, a bill (+), a payment (−) or the
 * deposit settlement (−), and the balance after it.
 */
function StatementRow({ row, settled, onDelete }) {
  const isPayment = row.kind === 'payment' || row.kind === 'settlement';
  const Icon = row.kind === 'opening' ? Landmark : row.kind === 'settlement' ? HandCoins : isPayment ? ArrowDownLeft : ArrowUpRight;

  let title;
  let detail;
  if (row.kind === 'opening') {
    title = row.change > 0 ? 'Old dues' : 'Paid ahead before the app';
    detail = 'From before the app';
  } else if (row.kind === 'settlement') {
    title = row.change > 0 ? 'Advance returned at move-out' : 'Paid from the deposit';
    detail = 'Move-out settlement';
  } else if (isPayment) {
    title = `Payment · ${MODE_LABEL[row.mode]}`;
    detail = [row.note, row.receivedBy && `received by ${row.receivedBy}`].filter(Boolean).join(' · ');
  } else {
    title = (
      <Link to={`/bills/${row._id}`} className="inline-flex items-center gap-1 text-brand-700 hover:underline">
        <FileText size={14} aria-hidden="true" />
        {row.label}
      </Link>
    );
    detail = row.due === 0 ? 'Paid' : settled ? 'Paid from the deposit' : row.paid > 0 ? `${formatRupees(row.due)} still due` : `Due ${formatDay(row.dueDate)}`;
  }

  return (
    <li className="flex items-start gap-3 py-2.5 text-sm">
      <span
        className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full ${
          isPayment ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
        }`}
      >
        <Icon size={16} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-slate-800">{title}</p>
        <p className="text-xs text-slate-500">
          {formatDay(row.date)}
          {detail ? ` · ${detail}` : ''}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className={`font-bold ${isPayment ? 'text-emerald-700' : 'text-slate-900'}`}>
          {row.change < 0 ? '−' : '+'}
          {formatRupees(Math.abs(row.change))}
        </p>
        <p className="text-xs text-slate-500">
          {row.balance < 0
            ? `${formatRupees(-row.balance)} ahead`
            : row.kind === 'settlement'
              ? 'settled'
              : `owes ${formatRupees(row.balance)}`}
        </p>
      </div>
      {row.kind === 'payment' && onDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete payment of ${formatRupees(-row.change)} on ${formatDay(row.date)}`}
          className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 size={16} aria-hidden="true" />
        </button>
      )}
    </li>
  );
}

function DeletePaymentDialog({ payment, onClose }) {
  const remove = useDeletePayment();
  return (
    <Modal open onClose={onClose} title="Delete this payment?">
      <div className="space-y-4">
        <ErrorBox error={remove.error} />
        <p className="text-slate-700">
          The payment of <span className="font-bold">{formatRupees(payment.amount)}</span> ({MODE_LABEL[payment.mode]}, paid on{' '}
          {formatDay(payment.date)}) will be deleted, and the family will owe that amount again. Only do this if it was
          entered by mistake.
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
