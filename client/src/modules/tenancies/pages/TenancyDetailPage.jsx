import {
  ArrowLeft,
  BellRing,
  Briefcase,
  CalendarDays,
  DoorOpen,
  Eye,
  IdCard,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  Siren,
  UsersRound,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { formatDay, todayISO } from '../../../shared/utils/date';
import { initials } from '../../../shared/utils/initials';
import { formatRupees } from '../../../shared/utils/money';
import { ordinal } from '../../../shared/utils/ordinal';
import { formatPhone } from '../../../shared/utils/phone';
import { EditTenantDialog } from '../components/EditTenantDialog';
import { EditTermsDialog } from '../components/EditTermsDialog';
import { IdProofViewer } from '../components/IdProofViewer';
import { CancelNoticeDialog, NoticeDialog } from '../components/NoticeDialog';
import { SettlementCard } from '../components/SettlementCard';
import { ID_PROOF_LABEL, PAYMENT_MODE_LABEL, TENANCY_STATUS } from '../constants';
import { useTenancy } from '../queries';
import { RentAccountCard } from '../../payments';

export function TenancyDetailPage() {
  const { tenancyId } = useParams();
  const { data: tenancy, isPending, error } = useTenancy(tenancyId);
  const [editing, setEditing] = useState(false);
  const [editingTerms, setEditingTerms] = useState(false);
  const [viewingId, setViewingId] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  if (isPending) return <div className="h-64 animate-pulse rounded-2xl bg-navy-900/10" />;
  if (error) {
    return (
      <section className="space-y-4">
        <BackLink />
        <ErrorBox error={error} />
      </section>
    );
  }

  const { tenant, room, house } = tenancy;

  return (
    <section className="space-y-5">
      <BackLink house={tenancy.status === 'closed' ? null : house} closed={tenancy.status === 'closed'} />

      <TenancyHeader tenancy={tenancy} onEdit={() => setEditing(true)} onNotice={() => setNoticeOpen(true)} />

      {tenancy.status === 'notice' && (
        <NoticeBanner tenancy={tenancy} onChange={() => setNoticeOpen(true)} onCancel={() => setCancelOpen(true)} />
      )}
      {tenancy.status === 'closed' && <SettlementCard tenancy={tenancy} />}

      <RentAccountCard
        tenancyId={tenancy._id}
        familyName={`${tenant.name} · ${room.name}, ${house.name}`}
        settlement={tenancy.settlement}
      />

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card
          title="Rent & deposit"
          icon={CalendarDays}
          action={
            tenancy.status !== 'closed' && (
              <button
                type="button"
                onClick={() => setEditingTerms(true)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-bold text-brand-700 hover:bg-brand-50"
              >
                <Pencil size={14} aria-hidden="true" />
                Edit
              </button>
            )
          }
        >
          <dl className="divide-y divide-slate-100">
            <Row label="Room" value={`${room.name} · ${house.name}`} />
            {tenancy.isExisting && tenancy.originalMoveInDate && (
              <Row label="Living here since" value={formatDay(tenancy.originalMoveInDate)} />
            )}
            <Row label={tenancy.isExisting ? 'App start date' : 'Moved in on'} value={formatDay(tenancy.startDate)} />
            <Row label="Rent" value={`${formatRupees(tenancy.rent)} / month`} strong />
            <Row label="Due on" value={`${ordinal(tenancy.dueDay)} of every month`} />
            <Row
              label="Notice period"
              value={tenancy.noticePeriodDays ? `${tenancy.noticePeriodDays} days` : 'None'}
            />
            {tenancy.startMeterReading !== null && (
              <Row label="Starting meter reading" value={tenancy.startMeterReading} />
            )}
            <Row label="Deposit" value={depositText(tenancy.deposit)} strong />
            {tenancy.isExisting && <Row label="Old dues" value={balanceText(tenancy.openingBalance)} />}
          </dl>
        </Card>

        <Card
          title="Family"
          icon={UsersRound}
          action={
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-bold text-brand-700 hover:bg-brand-50"
            >
              <Pencil size={14} aria-hidden="true" />
              Edit
            </button>
          }
        >
          <ul className="divide-y divide-slate-100">
            <Person name={tenant.name} detail="Head of the family" />
            {tenant.members.map((member, i) => (
              <Person key={i} name={member.name} detail={`${member.relation} · ${member.age} yrs`} />
            ))}
          </ul>
          <dl className="mt-2 divide-y divide-slate-100 border-t border-slate-100">
            <Row icon={Briefcase} label="Occupation" value={tenant.occupation} />
            <Row icon={MapPin} label="Native place" value={tenant.nativeAddress} />
            <Row
              icon={Siren}
              label="Emergency contact"
              value={
                tenant.emergencyContact?.name || tenant.emergencyContact?.phone
                  ? [tenant.emergencyContact.name, formatPhone(tenant.emergencyContact.phone)].filter(Boolean).join(' · ')
                  : ''
              }
            />
          </dl>
        </Card>

        <Card title="ID proof" icon={IdCard}>
          {tenant.idProof?.type ? (
            <p className="text-lg font-bold text-slate-900">
              {ID_PROOF_LABEL[tenant.idProof.type]}{' '}
              <span className="font-mono tracking-widest text-slate-500">···· {tenant.idProof.last4}</span>
            </p>
          ) : (
            <p className="text-slate-500">Not added yet.</p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {tenant.idProof?.file ? (
              <button
                type="button"
                onClick={() => setViewingId(true)}
                className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-navy-900 px-4 font-bold text-white hover:bg-navy-950"
              >
                <Eye size={18} aria-hidden="true" />
                View photo
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex min-h-12 items-center gap-2 rounded-lg px-4 font-bold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
              >
                {tenant.idProof?.type ? 'Add photo' : 'Add ID proof'}
              </button>
            )}
            <span className="flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck size={14} aria-hidden="true" />
              Private: visible only after login
            </span>
          </div>
        </Card>
      </div>

      <p className="text-xs text-slate-400">
        Added by {tenancy.createdBy?.name ?? 'someone'} on {formatDay(tenancy.createdAt)}
      </p>

      {editing && <EditTenantDialog open onClose={() => setEditing(false)} tenant={tenant} />}
      {editingTerms && <EditTermsDialog open onClose={() => setEditingTerms(false)} tenancy={tenancy} />}
      <IdProofViewer open={viewingId} onClose={() => setViewingId(false)} tenant={tenant} />
      {noticeOpen && <NoticeDialog open onClose={() => setNoticeOpen(false)} tenancy={tenancy} />}
      {cancelOpen && <CancelNoticeDialog open onClose={() => setCancelOpen(false)} tenancy={tenancy} />}
    </section>
  );
}

/** On notice: when they leave, with Move out / Change / Cancel. */
function NoticeBanner({ tenancy, onChange, onCancel }) {
  const lastDay = tenancy.lastDate.slice(0, 10);
  const today = todayISO();
  const daysLeft = Math.round((Date.parse(lastDay) - Date.parse(today)) / 86_400_000);
  const when =
    daysLeft > 1 ? `in ${daysLeft} days` : daysLeft === 1 ? 'tomorrow' : daysLeft === 0 ? 'today' : `${-daysLeft} days ago`;

  return (
    <section className="rounded-2xl bg-orange-50 p-4 ring-1 ring-orange-200 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-orange-500 text-white">
            <BellRing size={20} aria-hidden="true" />
          </span>
          <div>
            <p className="text-lg font-black text-orange-950">
              Leaving on {formatDay(tenancy.lastDate)} <span className="font-semibold text-orange-800">({when})</span>
            </p>
            <p className="text-sm text-orange-900">
              Notice given on {formatDay(tenancy.noticeDate)}.{' '}
              {daysLeft < 0 ? 'Their last day has passed: move them out to settle the deposit.' : 'Move them out on the day they leave.'}
            </p>
          </div>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Link
            to={`/tenants/${tenancy._id}/move-out`}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 text-sm font-bold text-white hover:bg-navy-950 sm:flex-none"
          >
            <DoorOpen size={16} aria-hidden="true" />
            Move out
          </Link>
          <button
            type="button"
            onClick={onChange}
            className="inline-flex min-h-11 items-center rounded-lg bg-white px-3 text-sm font-bold text-slate-700 ring-1 ring-orange-200 hover:bg-orange-100"
          >
            Change dates
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-bold text-orange-800 hover:bg-orange-100"
          >
            Cancel notice
          </button>
        </div>
      </div>
    </section>
  );
}

function TenancyHeader({ tenancy, onEdit, onNotice }) {
  const { tenant, room, house } = tenancy;
  const status = TENANCY_STATUS[tenancy.status];
  const people = tenant.members.length + 1;

  return (
    <header className="relative isolate overflow-hidden rounded-2xl bg-linear-to-br from-navy-800 via-navy-900 to-navy-950 p-5 text-white shadow-xl shadow-navy-900/20 sm:p-7">
      <div aria-hidden="true" className="absolute -top-20 -right-16 -z-10 size-72 rounded-full bg-white/[0.04]" />
      <div aria-hidden="true" className="absolute -bottom-24 left-1/3 -z-10 size-72 rounded-full bg-brand-500/20 blur-3xl" />

      <div className="flex flex-wrap items-start gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-amber-400 text-xl font-black text-navy-900 shadow-lg sm:size-16">
          {initials(tenant.name)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-black sm:text-3xl">{tenant.name}</h1>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${status.pill}`}>{status.label}</span>
            {tenancy.isExisting && (
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold ring-1 ring-white/20">
                Before the app
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-300">
            {room.name} · {house.name} · {people} {people === 1 ? 'person' : 'people'}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {/* tel: opens the phone dialler: one tap to call the family. */}
        <a
          href={`tel:+91${tenant.phone}`}
          className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-amber-400 px-4 font-bold text-navy-900 shadow-md hover:bg-amber-300"
        >
          <Phone size={18} aria-hidden="true" />
          {formatPhone(tenant.phone)}
        </a>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-white/10 px-4 font-bold ring-1 ring-white/20 transition hover:bg-white/20"
        >
          <Pencil size={16} aria-hidden="true" />
          Edit details
        </button>
        {tenancy.status === 'active' && (
          <>
            <button
              type="button"
              onClick={onNotice}
              className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-white/10 px-4 font-bold ring-1 ring-white/20 transition hover:bg-white/20"
            >
              <BellRing size={16} aria-hidden="true" />
              Give notice
            </button>
            <Link
              to={`/tenants/${tenancy._id}/move-out`}
              className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-white/10 px-4 font-bold ring-1 ring-white/20 transition hover:bg-white/20"
            >
              <DoorOpen size={16} aria-hidden="true" />
              Move out
            </Link>
          </>
        )}
      </div>

      <dl className={`mt-5 grid grid-cols-2 gap-2 sm:gap-3 ${tenancy.status === 'closed' ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}>
        <Stat label="Rent" value={formatRupees(tenancy.rent)} />
        <Stat label="Deposit" value={tenancy.deposit.amount ? formatRupees(tenancy.deposit.amount) : '—'} />
        <Stat label={tenancy.isExisting ? 'App start' : 'Moved in'} value={formatDay(tenancy.startDate, 'D MMM YY')} />
        {tenancy.status === 'closed' && <Stat label="Moved out" value={formatDay(tenancy.lastDate, 'D MMM YY')} />}
      </dl>
    </header>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl bg-white/[0.07] px-4 py-3 ring-1 ring-white/10">
      <dt className="text-xs font-semibold text-slate-300">{label}</dt>
      <dd className="mt-0.5 truncate text-xl font-black sm:text-2xl">{value}</dd>
    </div>
  );
}

function Card({ title, icon: Icon, action, children }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:p-5">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-navy-900">
          <span className="grid size-8 place-items-center rounded-lg bg-navy-900 text-amber-300">
            <Icon size={16} aria-hidden="true" />
          </span>
          {title}
        </h2>
        {action}
      </div>
      {children}
    </div>
  );
}

function Row({ label, value, strong, icon: Icon }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 py-2.5 text-sm">
      <dt className="flex items-center gap-1.5 text-slate-500">
        {Icon && <Icon size={14} aria-hidden="true" />}
        {label}
      </dt>
      <dd className={`text-right ${strong ? 'font-extrabold text-navy-900' : 'font-semibold text-slate-900'}`}>
        {value === '' || value === null || value === undefined ? '—' : value}
      </dd>
    </div>
  );
}

function Person({ name, detail }) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
        {initials(name)}
      </span>
      <div className="min-w-0 text-sm leading-tight">
        <p className="truncate font-bold text-slate-900">{name}</p>
        <p className="text-slate-500">{detail}</p>
      </div>
    </li>
  );
}

function BackLink({ house, closed }) {
  if (closed) {
    return (
      <Link to="/past-tenants" className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-navy-900">
        <ArrowLeft size={16} aria-hidden="true" />
        Past tenants
      </Link>
    );
  }
  return (
    <Link
      to={house ? `/houses/${house._id}` : '/tenants'}
      className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-navy-900"
    >
      <ArrowLeft size={16} aria-hidden="true" />
      {house ? house.name : 'Tenants'}
    </Link>
  );
}

function depositText(deposit) {
  if (!deposit.amount) return 'No deposit';
  if (deposit.receivedBeforeApp) return `${formatRupees(deposit.amount)} (paid before the app)`;
  const by = deposit.receivedBy?.name ? `, taken by ${deposit.receivedBy.name}` : '';
  return `${formatRupees(deposit.amount)} · ${PAYMENT_MODE_LABEL[deposit.mode]} on ${formatDay(deposit.receivedOn)}${by}`;
}

function balanceText(balance) {
  if (balance === 0) return 'Nothing due';
  if (balance > 0) return `They owed ${formatRupees(balance)}`;
  return `Paid ${formatRupees(-balance)} in advance`;
}
