import { BadgeCheck, Banknote, HandCoins, Smartphone, UserPlus, UserRoundCheck, Wallet } from 'lucide-react';
import { ordinal } from '../../shared/utils/ordinal';

/** Same values as the server. */
export const ID_PROOF_OPTIONS = [
  { value: 'aadhaar', label: 'Aadhaar card' },
  { value: 'pan', label: 'PAN card' },
  { value: 'voterId', label: 'Voter ID' },
  { value: 'drivingLicence', label: 'Driving licence' },
  { value: 'passport', label: 'Passport' },
  { value: 'other', label: 'Other' },
];

export const ID_PROOF_LABEL = Object.fromEntries(ID_PROOF_OPTIONS.map((o) => [o.value, o.label]));

export const TENANT_KIND_OPTIONS = [
  {
    value: 'new',
    label: 'New tenant',
    description: 'Moving in today or later',
    icon: UserPlus,
  },
  {
    value: 'existing',
    label: 'Existing tenant',
    description: 'Already living here before the app',
    icon: UserRoundCheck,
  },
];

export const PAYMENT_MODE_OPTIONS = [
  { value: 'cash', label: 'Cash', description: 'Paid in cash', icon: Banknote },
  { value: 'upi', label: 'UPI', description: 'GPay, PhonePe…', icon: Smartphone },
];

export const PAYMENT_MODE_LABEL = { cash: 'Cash', upi: 'UPI' };

/** Existing tenants: what they owed on the day the app took over. */
export const BALANCE_OPTIONS = [
  { value: 'none', label: 'Nothing due', description: 'All paid up', icon: BadgeCheck },
  { value: 'owe', label: 'They owe', description: 'Rent still to pay', icon: HandCoins },
  { value: 'advance', label: 'Paid ahead', description: 'Paid in advance', icon: Wallet },
];

/** Offered as suggestions; any relation can be typed. */
export const RELATION_SUGGESTIONS = [
  'Wife',
  'Husband',
  'Son',
  'Daughter',
  'Father',
  'Mother',
  'Brother',
  'Sister',
  'Daughter-in-law',
  'Grandson',
  'Granddaughter',
];

export const TENANCY_STATUS = {
  active: { label: 'Living here', pill: 'bg-emerald-500 text-white', dot: 'bg-emerald-500' },
  notice: { label: 'On notice', pill: 'bg-orange-500 text-white', dot: 'bg-orange-500' },
  closed: { label: 'Moved out', pill: 'bg-slate-200 text-slate-700', dot: 'bg-slate-400' },
};

/** Biggest file the server accepts (after the photo is made smaller on the phone). */
export const MAX_ID_FILE_MB = 5;

/** Rent due day: up to the 28th, so every month (even February) has it. */
export const DUE_DAY_OPTIONS = Array.from({ length: 28 }, (_, i) => ({
  value: String(i + 1),
  label: `${ordinal(i + 1)} of every month`,
}));

export const NOTICE_OPTIONS = [0, 15, 30, 45, 60, 90].map((days) => ({
  value: String(days),
  label: days === 0 ? 'No notice needed' : `${days} days`,
}));
