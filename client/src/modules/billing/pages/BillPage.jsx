import dayjs from 'dayjs';
import { ArrowLeft, MessageCircle, Printer, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Modal } from '../../../shared/ui/Modal';
import { formatDay, formatMonth } from '../../../shared/utils/date';
import { formatRupees, rupeesInWords } from '../../../shared/utils/money';
import { formatPhone } from '../../../shared/utils/phone';
import { floorLabel } from '../../houses';
import { useLedger } from '../../payments';
import { SendBillDialog } from '../components/SendBillDialog';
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

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <BackLink month={bill.month} house={bill.house?._id} />
        <div className="flex flex-wrap gap-2">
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

      <BillSheet bill={bill} />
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

/** The bill itself: what gets printed. */
function BillSheet({ bill }) {
  const { house, room, tenancy, period } = bill;
  const tenant = tenancy?.tenant;
  const isFlat = house?.type === 'flat';

  return (
    <article className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 print:rounded-none print:shadow-none print:ring-0">
      {/* Header band: who the bill is from, and the bill's number and dates. */}
      <header className="flex flex-col gap-5 bg-navy-900 px-6 py-6 text-white sm:flex-row sm:items-start sm:justify-between sm:px-8 print:bg-white print:px-0 print:text-navy-900">
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-[0.2em] text-amber-300 uppercase print:text-amber-700">Rent bill</p>
          <h1 className="mt-1 text-2xl font-extrabold break-words">{house?.name}</h1>
          {house?.address && (
            <p className="mt-1 max-w-sm text-sm whitespace-pre-line text-slate-300 print:text-slate-600">
              {house.address}
            </p>
          )}
        </div>
        <dl className="grid shrink-0 grid-cols-[auto_auto] gap-x-4 gap-y-1 text-sm sm:text-right">
          <dt className="text-slate-300 print:text-slate-500">Bill No.</dt>
          <dd className="font-bold">{billNo(bill.number)}</dd>
          <dt className="text-slate-300 print:text-slate-500">Bill date</dt>
          <dd className="font-semibold">{dayjs(bill.createdAt).format('D MMM YYYY')}</dd>
          <dt className="text-slate-300 print:text-slate-500">Bill for</dt>
          <dd className="font-semibold">{formatMonth(bill.month)}</dd>
        </dl>
      </header>

      <div className="space-y-6 px-6 py-6 sm:px-8 print:px-0">
        {/* Billed to + period */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
            <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">Billed to</p>
            <p className="mt-1 text-lg font-extrabold text-navy-900">{tenant?.name ?? '—'}</p>
            {tenant?.phone && <p className="text-sm text-slate-600">{formatPhone(tenant.phone)}</p>}
            <p className="mt-1 text-sm text-slate-600">
              {isFlat ? 'Flat' : `${room?.name} · ${floorLabel(room?.floor)}`}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
            <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">Period</p>
            <p className="mt-1 text-lg font-extrabold text-navy-900">
              {formatDay(period.from, 'D MMM')} – {formatDay(period.to)}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Please pay by <span className="font-bold text-navy-900">{formatDay(bill.dueDate, 'D MMMM YYYY')}</span>
            </p>
          </div>
        </div>

        {/* Charges */}
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b-2 border-navy-900 text-left text-[11px] tracking-wider text-slate-500 uppercase">
              <th scope="col" className="w-8 py-2 pr-2 font-bold">#</th>
              <th scope="col" className="py-2 pr-2 font-bold">Description</th>
              <th scope="col" className="py-2 text-right font-bold">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bill.lines.map((line, i) => (
              <tr key={i} className="align-top">
                <td className="py-3 pr-2 text-slate-400">{i + 1}</td>
                <td className="py-3 pr-2 text-slate-700">{line.label}</td>
                <td className="py-3 text-right font-semibold whitespace-nowrap text-slate-900">
                  {formatRupees(line.amount)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-navy-900">
              <th scope="row" colSpan={2} className="pt-3 text-left text-base font-extrabold text-navy-900">
                Total amount
              </th>
              <td className="pt-3 text-right text-xl font-black whitespace-nowrap text-navy-900">
                {formatRupees(bill.total)}
              </td>
            </tr>
          </tfoot>
        </table>

        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <span className="font-bold">In words:</span> {rupeesInWords(bill.total)}
        </p>

        <footer className="space-y-1 border-t border-dashed border-slate-200 pt-4 text-xs text-slate-500">
          <p>
            This bill is for {formatMonth(bill.month)} only. Dues from earlier months, if any, are not included.
          </p>
          <p>Rent is paid after the month ends. Thank you!</p>
        </footer>
      </div>
    </article>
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
