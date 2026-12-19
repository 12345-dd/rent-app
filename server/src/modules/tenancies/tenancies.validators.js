import { z } from 'zod';
import {
  isoDate,
  notEmpty,
  objectId,
  optionalPhone,
  optionalText,
  paise,
  phone,
  signedPaise,
  text,
} from '../../shared/validation/common.js';
import { addDaysISO, todayISO } from '../../shared/utils/date.js';
import { PAYMENT_MODES, TENANCY_STATUSES } from './tenancy.model.js';
import { ID_PROOF_TYPES } from './tenant.model.js';

// ---------- Tenant (the family) ----------

const memberSchema = z.object({
  name: text('Member name', { max: 60 }),
  age: z
    .number({ error: 'Age is required' })
    .int('Age must be a whole number')
    .min(0, 'Age cannot be negative')
    .max(120, 'Age looks wrong'),
  relation: text('Relation', { max: 30 }),
});

const last4Text = z
  .string()
  .transform((value) => value.replace(/\s/g, '').toUpperCase())
  .pipe(z.string().regex(/^([A-Z0-9]{4})?$/, 'Enter only the last 4 characters of the ID number'));

/** Aadhaar numbers are digits only, so its last 4 must be digits too. */
function checkLast4(idProof, ctx) {
  if (idProof.type === 'aadhaar' && !/^\d{4}$/.test(idProof.last4)) {
    ctx.addIssue({ code: 'custom', path: ['last4'], message: 'Enter the last 4 digits of the Aadhaar number' });
  }
}

/** New tenants: the ID type and its last 4 characters are required. */
const requiredIdProof = z
  .object(
    {
      type: z.enum(ID_PROOF_TYPES, { error: 'Choose the ID proof type' }),
      last4: last4Text.refine((v) => v.length === 4, 'Enter the last 4 characters of the ID number'),
    },
    { error: 'Enter the ID proof type and its last 4 characters' },
  )
  .superRefine(checkLast4);

/** Existing tenants and edits: optional, but type and last 4 go together. */
const optionalIdProof = z
  .object({
    type: z.enum(ID_PROOF_TYPES, { error: 'Choose the ID proof type' }).nullable().default(null),
    last4: last4Text.default(''),
  })
  .superRefine((idProof, ctx) => {
    if (idProof.type && !idProof.last4) {
      ctx.addIssue({ code: 'custom', path: ['last4'], message: 'Enter the last 4 characters of the ID number' });
    } else if (!idProof.type && idProof.last4) {
      ctx.addIssue({ code: 'custom', path: ['type'], message: 'Choose the ID proof type' });
    } else {
      checkLast4(idProof, ctx);
    }
  });

// No .default() here on purpose: the PATCH schema below makes these
// optional, and Zod would still fill in defaults for fields that were not
// sent, so editing only the phone would wipe the occupation, members, etc.
const tenantFields = {
  name: text('Name', { max: 60 }),
  phone: phone('Phone'),
  occupation: optionalText('Occupation', { max: 60 }),
  nativeAddress: optionalText('Native address', { max: 200 }),
  members: z.array(memberSchema).max(15, 'At most 15 family members'),
  emergencyContact: z.object({
    name: optionalText('Emergency contact name', { max: 60 }),
    phone: optionalPhone('Emergency contact phone'),
  }),
};

/** Move-in: the optional details default to empty. */
const tenantWithDefaults = {
  ...tenantFields,
  occupation: tenantFields.occupation.default(''),
  nativeAddress: tenantFields.nativeAddress.default(''),
  members: tenantFields.members.default([]),
  emergencyContact: tenantFields.emergencyContact.default({ name: '', phone: '' }),
};

const newTenantSchema = z.object({ ...tenantWithDefaults, idProof: requiredIdProof });
const existingTenantSchema = z.object({
  ...tenantWithDefaults,
  idProof: optionalIdProof.default({ type: null, last4: '' }),
});

/** PATCH /api/tenants/:id: only the fields sent change; the ID photo may come as a file. */
export const updateTenantSchema = z
  .object({ ...tenantFields, idProof: optionalIdProof })
  .partial();

// ---------- Tenancy terms ----------

const notFuture = (iso) => iso <= todayISO();

const rent = paise('Rent').min(100, 'Rent must be at least ₹1');
// Up to the 28th, so every month (even February) has the due day.
const dueDay = z
  .number({ error: 'Rent due day is required' })
  .int('Rent due day must be a whole number')
  .min(1, 'Rent due day must be between 1 and 28')
  .max(28, 'Rent due day must be between 1 and 28');
const noticePeriodDays = z
  .number()
  .int('Notice period must be a whole number of days')
  .min(0, 'Notice period cannot be negative')
  .max(180, 'Notice period can be at most 180 days');
// Required only for houses with submeters; checked in the service, which knows the house.
const meterReading = z
  .number()
  .int('Meter reading must be a whole number')
  .min(0, 'Meter reading cannot be negative')
  .max(10_000_000, 'Meter reading looks wrong')
  .nullable();

const termsFields = {
  room: objectId,
  rent,
  dueDay,
  noticePeriodDays: noticePeriodDays.default(30),
  startMeterReading: meterReading.default(null),
};

/**
 * A family moving in from today on.
 * The deposit is taken now; who took it is the logged-in user (set by the server).
 */
const newMoveInSchema = z.object({
  isExisting: z.literal(false),
  tenant: newTenantSchema,
  ...termsFields,
  startDate: isoDate('Move-in date')
    .refine((iso) => iso >= todayISO(), 'Move-in date must be today or later')
    .refine((iso) => iso <= addDaysISO(todayISO(), 90), 'Move-in date must be within the next 90 days'),
  deposit: z
    .object({
      amount: paise('Deposit'),
      mode: z.enum(PAYMENT_MODES, { error: 'Choose cash or UPI' }).nullable().default(null),
      receivedOn: isoDate('Deposit date')
        .refine(notFuture, 'Deposit date cannot be in the future')
        .nullable()
        .default(null),
    })
    // How and when it was paid matters only if something was paid.
    .superRefine((deposit, ctx) => {
      if (deposit.amount === 0) return;
      if (!deposit.mode) ctx.addIssue({ code: 'custom', path: ['mode'], message: 'Choose cash or UPI' });
      if (!deposit.receivedOn) {
        ctx.addIssue({ code: 'custom', path: ['receivedOn'], message: 'Enter the date the deposit was received' });
      }
    }),
});

/**
 * A family that already lived here before the app.
 * The app takes over on startDate (best: their usual rent day): rent months
 * run from that day, and openingBalance carries whatever they owed (or had
 * paid ahead) on that day.
 */
const existingMoveInSchema = z
  .object({
    isExisting: z.literal(true),
    tenant: existingTenantSchema,
    ...termsFields,
    originalMoveInDate: isoDate('Original move-in date')
      .refine(notFuture, 'Original move-in date cannot be in the future')
      .nullable()
      .default(null),
    startDate: isoDate('Start date')
      .refine(notFuture, 'Start date cannot be in the future')
      .refine((iso) => iso >= addDaysISO(todayISO(), -31), 'Start date must be within the last month'),
    openingBalance: signedPaise('Opening balance'),
    deposit: z.object({
      amount: paise('Deposit'),
      mode: z.enum(PAYMENT_MODES, { error: 'Choose cash or UPI' }).nullable().default(null),
      receivedOn: isoDate('Deposit date')
        .refine(notFuture, 'Deposit date cannot be in the future')
        .nullable()
        .default(null),
    }),
  })
  .refine(
    (data) => !data.originalMoveInDate || data.originalMoveInDate <= data.startDate,
    { path: ['originalMoveInDate'], message: 'Original move-in date must be on or before the start date' },
  );

/** POST /api/tenancies/move-in. `isExisting` picks which set of rules applies. */
export const moveInSchema = z.discriminatedUnion(
  'isExisting',
  [newMoveInSchema, existingMoveInSchema],
  { error: 'Choose new tenant or existing tenant' },
);

/** GET /api/tenancies?status=active,notice (default: everyone living here now). */
export const listTenanciesQuery = z.object({
  status: z
    .string()
    .default('active,notice')
    .transform((value) => value.split(',').map((s) => s.trim()))
    .pipe(z.array(z.enum(TENANCY_STATUSES, { error: 'status must be active, notice or closed' })).min(1)),
});

/**
 * PATCH /api/tenancies/:id: change the rent terms; only the fields sent change.
 * No defaults here (see the tenant fields above for why). The start date may
 * go back up to a year, to correct it; the service checks the rest (an
 * existing family's date can't be in the future, nothing that moves the
 * start once bills exist, old dues only for existing families).
 */
export const updateTenancySchema = z
  .object({
    startDate: isoDate('Start date')
      .refine((iso) => iso >= addDaysISO(todayISO(), -366), 'Start date can be at most a year ago')
      .refine((iso) => iso <= addDaysISO(todayISO(), 90), 'Start date must be within the next 90 days'),
    rent,
    dueDay,
    noticePeriodDays,
    startMeterReading: meterReading,
    openingBalance: signedPaise('Old dues'),
  })
  .partial()
  .refine(notEmpty, 'Nothing to update');

// ---------- Notice ----------

/**
 * POST /tenancies/:id/notice: the day the family said they will leave, and
 * optionally their last day. Without a last day the server uses
 * notice date + notice period. Sending it again changes the notice.
 */
export const noticeSchema = z
  .object({
    noticeDate: isoDate('Notice date').refine((iso) => iso <= todayISO(), 'The notice date cannot be in the future'),
    lastDate: isoDate('Last day').optional(),
  })
  .refine((v) => !v.lastDate || v.lastDate >= v.noticeDate, {
    path: ['lastDate'],
    message: 'The last day cannot be before the notice date',
  })
  .refine((v) => !v.lastDate || v.lastDate <= addDaysISO(v.noticeDate, 366), {
    path: ['lastDate'],
    message: 'The last day must be within a year of the notice',
  });
