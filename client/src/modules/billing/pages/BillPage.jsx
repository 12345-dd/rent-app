import dayjs from 'dayjs';
import { ArrowLeft, CircleCheck, IndianRupee, MessageCircle, Printer, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Modal } from '../../../shared/ui/Modal';
import { formatDay, formatMonth } from '../../../shared/utils/date';
import { formatRupees, rupeesInWords } from '../../../shared/utils/money';
import { formatPhone } from '../../../shared/utils/phone';
import { floorLabel } from '../../houses';
import { RecordPaymentDialog, useLedger } from '../../payments';
import { SendBillDialog } from '../components/SendBillDialog';
import { amountsToPay, receivedText } from '../utils/billMessage';
import { Logo } from '../../../shared/ui/Logo';
import { useBill, useDeleteBill } from '../queries';

/** Bill No. 7 -> "0007". Bills made before numbering have none. */
const billNo = (number) => (number ? String(number).padStart(4, '0') : '—');

/**
 * One bill laid out like a printed rent bill. "Print / Save as PDF" uses the
 * browser's print dialog; the app's sidebar and bars are hidden when printing
 * (see the print: classes in AppLayout), so only the bill is on the page.
 */
export function BillPage() {
  const { billId } = useParams();
  const { data: bill, isPending, error } = useBill(billId);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sending, setSending] = useState(false);
  const [paying, setPaying] = useState(false);
  // Their rent account, so the message can say what is already paid and what else is due.
  const tenancyId = bill?.tenancy?._id;
  const ledger = useLedger(tenancyId, { enabled: Boolean(tenancyId) });

  if (isPending) return <div className="mx-auto h-[36rem] max-w-3xl animate-pulse rounded-2xl bg-navy-900/10" />;
  if (error) {
    return (
      <section className="space-y-4">
        <BackLink />
        <ErrorBox error={error} />
      </section>
    );
  }

  const pay = ledger.data ? amountsToPay({ bill, ledger: ledger.data }) : null;
  // A family that moved out was settled from the deposit: no more payments.
  const canPay = pay && pay.totalToPay > 0 && bill.tenancy?.status !== 'closed';

  return (
    <section className="mx-auto max-w-3xl space-y-4 print:max-w-none print:space-y-0">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <BackLink month={bill.month} house={bill.house?._id} />
        <div className="flex flex-wrap gap-2">
          {canPay && (
            <Button size="sm" onClick={() => setPaying(true)}>
              <IndianRupee size={18} aria-hidden="true" />
              Record payment
            </Button>
          )}
          <Button
            variant="whatsapp"
            size="sm"
            onClick={() => setSending(true)}
            loading={Boolean(tenancyId) && ledger.isPending}
          >
            <MessageCircle size={18} aria-hidden="true" />
            Send on WhatsApp
          </Button>
          <Button variant="accent" size="sm" onClick={() => window.print()}>
            <Printer size={18} aria-hidden="true" />
            Print / Save as PDF
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={18} aria-hidden="true" />
            Delete bill
          </Button>
        </div>
      </div>

      <BillSheet bill={bill} pay={pay} />
      <RecordPaymentDialog
        open={paying}
        onClose={() => setPaying(false)}
        tenancyId={tenancyId}
        owes={pay?.totalToPay ?? 0}
        familyName={bill.tenancy?.tenant?.name}
      />
      {sending && <SendBillDialog bill={bill} ledger={ledger.data} onClose={() => setSending(false)} />}
      {confirmDelete && <DeleteBillDialog bill={bill} onClose={() => setConfirmDelete(false)} />}
    </section>
  );
}

function BackLink({ month, house }) {
  const params = new URLSearchParams();
  if (month) params.set('month', month);
  if (house) params.set('house', house);
  const query = params.toString();
  return (
    <Link
      to={`/billing${query ? `?${query}` : ''}`}
      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 hover:text-navy-900"
    >
      <ArrowLeft size={18} aria-hidden="true" />
      Back to billing
    </Link>
  );
}

/**
 * The bill itself: what gets printed. On paper it fills one A4 page edge to
 * edge (see @page in index.css): navy header, who it's for, the charges, what
 * is paid and what is left, a signature line and a footer at the bottom.
 * `pay` comes from the family's rent account; null while it loads.
 */
function BillSheet({ bill, pay }) {
  const { house, room, tenancy, period } = bill;
  const tenant = tenancy?.tenant;
  const isFlat = house?.type === 'flat';
  const status = !pay ? null : pay.thisDue <= 0 ? 'paid' : pay.thisDue < bill.total ? 'part' : 'due';
  const paidOfThis = pay ? bill.total - pay.thisDue : 0;

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 print:min-h-[296mm] print:rounded-none print:shadow-none print:ring-0">
      {/* Header band: who the bill is from, and the bill's number and dates. */}
      <header className="relative overflow-hidden bg-navy-900 px-6 py-7 text-white sm:px-10 print:px-[14mm] print:py-[11mm]">
        <div aria-hidden="true" className="absolute -top-16 -right-16 size-56 rounded-full bg-amber-400/10" />
        <div aria-hidden="true" className="absolute -right-4 -bottom-24 size-44 rounded-full bg-brand-500/15" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between print:flex-row print:items-start print:justify-between">
          <div className="min-w-0">
            <Logo tone="light" size="sm" />
            <h1 className="mt-5 text-3xl font-extrabold break-words">{house?.name}</h1>
            {house?.address && (
              <p className="mt-1 max-w-xs text-sm whitespace-pre-line text-slate-300">{house.address}</p>
            )}
          </div>
          <div className="shrink-0 sm:text-right print:text-right">
            <p className="text-xs font-bold tracking-[0.3em] text-amber-400 uppercase">Rent bill</p>
            <p className="mt-1 text-3xl font-black tracking-tight">#{billNo(bill.number)}</p>
            <dl className="mt-3 grid grid-cols-[auto_auto] gap-x-4 gap-y-1 text-sm sm:justify-end print:justify-end">
              <dt className="text-slate-400">Bill date</dt>
              <dd className="font-semibold">{dayjs(bill.createdAt).format('D MMM YYYY')}</dd>
              <dt className="text-slate-400">Bill for</dt>
              <dd className="font-semibold">{formatMonth(bill.month)}</dd>
            </dl>
          </div>
        </div>
      </header>
      <div aria-hidden="true" className="h-1.5 bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500" />

      <div className="flex flex-1 flex-col gap-7 px-6 py-7 sm:px-10 print:px-[14mm] print:py-[10mm]">
        {/* Billed to + period */}
        <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
          <InfoBox title="Billed to">
            <p className="text-lg font-extrabold text-navy-900 capitalize">{tenant?.name ?? '—'}</p>
            {tenant?.phone && <p className="text-sm text-slate-600">+91 {formatPhone(tenant.phone)}</p>}
            <p className="mt-1 text-sm text-slate-600">
              {isFlat ? 'Flat' : `${room?.name} · ${floorLabel(room?.floor)}`}
            </p>
          </InfoBox>
          <InfoBox title="Rent period">
            <p className="text-lg font-extrabold text-navy-900">
              {formatDay(period.from, 'D MMM')} – {formatDay(period.to)}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Please pay by <span className="font-bold text-navy-900">{formatDay(bill.dueDate, 'D MMMM YYYY')}</span>
            </p>
            {status && <StatusStamp status={status} />}
          </InfoBox>
        </div>

        {/* Charges */}
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-navy-900/[0.04] text-left text-[11px] tracking-wider text-slate-500 uppercase">
              <th scope="col" className="w-10 rounded-l-lg py-2.5 pl-3 font-bold">#</th>
              <th scope="col" className="py-2.5 pr-2 font-bold">Description</th>
              <th scope="col" className="rounded-r-lg py-2.5 pr-3 text-right font-bold">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bill.lines.map((line, i) => (
              <tr key={i} className="align-top">
                <td className="py-3.5 pl-3 text-slate-400">{String(i + 1).padStart(2, '0')}</td>
                <td className="py-3.5 pr-2 text-[15px] text-slate-700">{line.label}</td>
                <td className="py-3.5 pr-3 text-right text-[15px] font-semibold whitespace-nowrap text-slate-900">
                  {formatRupees(line.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {pay?.received.length > 0 && <PaymentsReceived received={pay.received} paidInFull={status === 'paid'} />}

        {/* Total, in words, and what is left to pay */}
        <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-start print:grid-cols-[1fr_auto] print:items-start">
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
            <span className="block text-[11px] font-bold tracking-wider text-amber-700 uppercase">Amount in words</span>
            <span className="mt-0.5 block font-semibold">{rupeesInWords(bill.total)}</span>
          </p>
          <div className="min-w-64 overflow-hidden rounded-xl ring-1 ring-slate-200">
            <SumRow label="Bill total" value={formatRupees(bill.total)} />
            {pay && paidOfThis > 0 && <SumRow label="Already paid" value={`− ${formatRupees(paidOfThis)}`} tone="good" />}
            {pay?.others.map((row) => (
              <SumRow key={row.label} label={row.label} value={formatRupees(row.amount)} />
            ))}
            <div className="flex items-center justify-between gap-6 bg-navy-900 px-4 py-3 text-white">
              <span className="text-sm font-bold">{pay ? 'Total to pay' : 'Total amount'}</span>
              <span className="text-2xl font-black whitespace-nowrap">
                {formatRupees(pay ? Math.max(0, pay.totalToPay) : bill.total)}
              </span>
            </div>
          </div>
        </div>

        {/* Pushes the signature and footer to the bottom of the printed page. */}
        <div className="flex-1" />

        <div className="flex flex-col gap-8 pt-6 sm:flex-row sm:items-end sm:justify-between print:flex-row print:items-end print:justify-between">
          <ul className="max-w-sm space-y-1 text-xs text-slate-500">
            <li>Rent is paid after the month ends.</li>
            <li>Electricity is worked out from the meter reading or the shared bill, as shown above.</li>
            <li>Please keep this bill for your records.</li>
          </ul>
          <div className="w-44 shrink-0 self-end text-center">
            <div className="border-t border-slate-400 pt-1.5 text-xs font-semibold text-slate-600">Received by</div>
          </div>
        </div>
      </div>

      <footer className="flex items-center justify-between gap-4 border-t border-slate-100 bg-slate-50 px-6 py-3 text-xs text-slate-500 sm:px-10 print:px-[14mm]">
        <span className="font-semibold text-navy-900">Thank you!</span>
        <span>
          {house?.name} · Bill #{billNo(bill.number)}
        </span>
      </footer>
    </article>
  );
}

/** The payments that paid this bill: when, how, who took the money, how much of it went to this bill. */
function PaymentsReceived({ received, paidInFull }) {
  return (
    <div className={`rounded-xl p-4 ring-1 ${paidInFull ? 'bg-emerald-50 ring-emerald-200' : 'bg-slate-50 ring-slate-200/70'}`}>
      <p
        className={`flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase ${paidInFull ? 'text-emerald-700' : 'text-slate-500'}`}
      >
        <CircleCheck size={14} aria-hidden="true" />
        {paidInFull ? 'Paid in full' : 'Payments received'}
      </p>
      <ul className="mt-2 space-y-1.5 text-sm">
        {received.map((part, i) => (
          <li key={part.payment ?? i} className="flex items-baseline justify-between gap-4">
            <span className="text-slate-700">
              {part.paidOn ? (
                <>
                  <span className="font-semibold text-navy-900">{formatDay(part.paidOn)}</span>
                  {' · '}
                  {part.mode === 'upi' ? 'UPI' : 'Cash'}
                  {part.receivedBy && (
                    <>
                      {' · received by '}
                      <span className="font-semibold text-navy-900">{part.receivedBy}</span>
                    </>
                  )}
                </>
              ) : (
                receivedText(part)
              )}
            </span>
            <span className="shrink-0 font-semibold whitespace-nowrap text-emerald-700">{formatRupees(part.amount)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function InfoBox({ title, children }) {
  return (
    <div className="relative rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
      <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">{title}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function SumRow({ label, value, tone }) {
  return (
    <div className="flex items-center justify-between gap-6 border-b border-slate-100 px-4 py-2.5 text-sm">
      <span className="text-slate-600">{label}</span>
      <span className={`font-semibold whitespace-nowrap ${tone === 'good' ? 'text-emerald-700' : 'text-slate-900'}`}>
        {value}
      </span>
    </div>
  );
}

const STAMP = {
  paid: { text: 'Paid', className: 'text-emerald-700 ring-emerald-600 bg-emerald-50' },
  part: { text: 'Part paid', className: 'text-amber-700 ring-amber-500 bg-amber-50' },
  due: { text: 'Unpaid', className: 'text-red-700 ring-red-500 bg-red-50' },
};

/** A rubber-stamp style badge: is this bill paid? (from the rent account, FIFO) */
function StatusStamp({ status }) {
  const s = STAMP[status];
  return (
    <span
      className={`absolute top-3 right-3 -rotate-6 rounded-md px-2.5 py-1 text-xs font-black tracking-widest uppercase ring-2 ${s.className}`}
    >
      {s.text}
    </span>
  );
}

/** "Delete this bill?" with what it removes; then back to billing for that house and month. */
function DeleteBillDialog({ bill, onClose }) {
  const navigate = useNavigate();
  const remove = useDeleteBill();
  const sharedElectricity = bill.lines.some((line) => line.type === 'electricity' && line.label.includes('share'));

  const onDelete = () =>
    remove.mutate(bill._id, {
      onSuccess: () => navigate(`/billing?month=${bill.month}&house=${bill.house?._id ?? ''}`, { replace: true }),
    });

  return (
    <Modal open onClose={onClose} title="Delete this bill?">
      <div className="space-y-4">
        <ErrorBox error={remove.error} />
        <p className="text-slate-700">
          The {formatMonth(bill.month)} bill of <span className="font-bold">{bill.tenancy?.tenant?.name}</span> (
          {formatRupees(bill.total)}) will be deleted, with its meter reading. You can make it again from Billing.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
          <li>Only a family's newest bill can be deleted.</li>
          {sharedElectricity && (
            <li>
              The shared electricity bill was split with the other families. To split it again, delete their{' '}
              {formatMonth(bill.month)} bills too.
            </li>
          )}
        </ul>
        <div className="flex gap-3 border-t border-slate-100 pt-4">
          <Button variant="secondary" onClick={onClose} disabled={remove.isPending}>
            Cancel
          </Button>
          <Button variant="danger" className="flex-1" onClick={onDelete} loading={remove.isPending}>
            <Trash2 size={18} aria-hidden="true" />
            Delete bill
          </Button>
        </div>
      </div>
    </Modal>
  );
}
