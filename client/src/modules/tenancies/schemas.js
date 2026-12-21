import { z } from 'zod';
import { addDaysISO, todayISO } from '../../shared/utils/date';
import { cleanPhone, MOBILE_PATTERN } from '../../shared/utils/phone';
import { rupeesField } from '../../shared/validation/money';

// Same rules as server/src/modules/tenancies/tenancies.validators.js.
// Inputs are text; after validation, money is paise and numbers are numbers.

const phoneField = (label, { required = true } = {}) =>
  z
    .string()
    .transform(cleanPhone)
    .superRefine((v, ctx) => {
      if (v === '') {
        if (required) ctx.addIssue({ code: 'custom', message: 'Enter the 10-digit mobile number' });
      } else if (!/^\d{10}$/.test(v)) {
        ctx.addIssue({ code: 'custom', message: `${label} must be exactly 10 digits (you typed ${v.replace(/\D/g, '').length})` });
      } else if (!MOBILE_PATTERN.test(v)) {
        ctx.addIssue({ code: 'custom', message: 'A mobile number starts with 6, 7, 8 or 9' });
      }
    });

/** A whole number typed as text ("12") -> 12. Empty -> null when not required. */
const wholeNumber = (label, { min, max, required = true }) =>
  z.string().transform((value, ctx) => {
    const text = value.trim();
    if (text === '') {
      if (!required) return null;
      ctx.addIssue({ code: 'custom', message: `Enter the ${label}` });
      return z.NEVER;
    }
    if (!/^\d+$/.test(text)) {
      ctx.addIssue({ code: 'custom', message: `Enter the ${label} as a whole number` });
      return z.NEVER;
    }
    const n = Number(text);
    if (n < min || n > max) {
      ctx.addIssue({ code: 'custom', message: `The ${label} must be between ${min} and ${max}` });
      return z.NEVER;
    }
    return n;
  });

const memberSchema = z.object({
  name: z.string().trim().min(1, 'Enter the name').max(60, 'Name is too long'),
  age: wholeNumber('age', { min: 0, max: 120 }),
  relation: z.string().trim().min(1, 'Enter the relation').max(30, 'Too long'),
});

/** Fields describing the family: used by move-in and by "Edit details". */
const tenantFields = (idRequired) => ({
  name: z.string().trim().min(2, 'Enter the name of the head of the family').max(60, 'Name is too long'),
  phone: phoneField('Mobile number'),
  occupation: z.string().trim().max(60, 'Too long'),
  nativeAddress: z.string().trim().max(200, 'Address is too long'),
  emergencyName: z.string().trim().max(60, 'Name is too long'),
  emergencyPhone: phoneField('Emergency mobile number', { required: false }),
  members: z.array(memberSchema).max(15, 'At most 15 family members'),
  idType: idRequired ? z.string().min(1, 'Choose the ID proof type') : z.string(),
  idLast4: z
    .string()
    .transform((v) => v.replace(/\s/g, '').toUpperCase())
    .refine((v) => (idRequired ? /^[A-Z0-9]{4}$/.test(v) : /^([A-Z0-9]{4})?$/.test(v)), {
      message: 'Enter the last 4 characters of the ID number',
    }),
});

/** ID type and last 4 go together; Aadhaar's last 4 are digits. */
function checkIdProof(data, ctx) {
  if (data.idType && !data.idLast4) {
    ctx.addIssue({ code: 'custom', path: ['idLast4'], message: 'Enter the last 4 characters of the ID number' });
  } else if (!data.idType && data.idLast4) {
    ctx.addIssue({ code: 'custom', path: ['idType'], message: 'Choose the ID proof type' });
  } else if (data.idType === 'aadhaar' && !/^\d{4}$/.test(data.idLast4)) {
    ctx.addIssue({ code: 'custom', path: ['idLast4'], message: 'Enter the last 4 digits of the Aadhaar number' });
  }
}

/**
 * The move-in form. The rules depend on the choices that shape the form:
 * new or existing tenant, and whether the house has submeters.
 */
export function moveInFormSchema({ isExisting, hasSubmeter }) {
  const today = todayISO();
  // An existing family's start is worked out from "living here since" (rentMonthStart).
  const startDate = isExisting
    ? z.string()
    : z
        .string()
        .min(1, 'Enter the move-in date')
        .refine((d) => d >= today, 'The move-in date must be today or later')
        .refine((d) => d <= addDaysISO(today, 90), 'The move-in date must be within 90 days');

  return z
    .object({
      ...tenantFields(!isExisting),
      startDate,
      originalMoveInDate: isExisting
        ? z
            .string()
            .min(1, 'Enter the date they moved in')
            .refine((d) => d <= today, 'This date cannot be in the future')
        : z.string(),
      rent: rupeesField('rent', { min: 100 }),
      dueDay: wholeNumber('due day', { min: 1, max: 28 }),
      noticePeriodDays: wholeNumber('notice period', { min: 0, max: 180 }),
      startMeterReading: wholeNumber('meter reading', { min: 0, max: 10_000_000, required: hasSubmeter }),
      depositAmount: rupeesField('deposit', { required: false }),
      depositMode: z.enum(['cash', 'upi', '']),
      depositDate: z.string().refine((d) => d === '' || d <= today, 'The deposit date cannot be in the future'),
      balanceKind: z.enum(['none', 'owe', 'advance']),
      balanceAmount: rupeesField('amount', { required: false }),
    })
    .superRefine((data, ctx) => {
      checkIdProof(data, ctx);
      if (!isExisting && data.depositAmount > 0) {
        if (!data.depositMode) ctx.addIssue({ code: 'custom', path: ['depositMode'], message: 'Choose cash or UPI' });
        if (!data.depositDate) {
          ctx.addIssue({ code: 'custom', path: ['depositDate'], message: 'Enter the date the deposit was received' });
        }
      }
      if (isExisting && data.balanceKind !== 'none' && data.balanceAmount <= 0) {
        ctx.addIssue({ code: 'custom', path: ['balanceAmount'], message: 'Enter the amount' });
      }
    });
}

/** Starting values of the move-in form, from the room's usual rent and deposit. */
export function moveInDefaults(room) {
  return {
    name: '',
    phone: '',
    occupation: '',
    nativeAddress: '',
    emergencyName: '',
    emergencyPhone: '',
    members: [],
    idType: '',
    idLast4: '',
    startDate: todayISO(),
    originalMoveInDate: '',
    rent: room ? String(room.defaultRent / 100) : '',
    // Rent months start on the move-in day, so rent is due on that day of the month.
    dueDay: String(Math.min(Number(todayISO().slice(8, 10)), 28)),
    noticePeriodDays: '30',
    startMeterReading: '',
    depositAmount: room?.defaultDeposit ? String(room.defaultDeposit / 100) : '',
    depositMode: 'cash',
    depositDate: todayISO(),
    balanceKind: 'none',
    balanceAmount: '',
  };
}

function toTenantPayload(data) {
  return {
    name: data.name,
    phone: data.phone,
    occupation: data.occupation,
    nativeAddress: data.nativeAddress,
    members: data.members,
    emergencyContact: { name: data.emergencyName, phone: data.emergencyPhone },
    idProof: { type: data.idType || null, last4: data.idLast4 },
  };
}

/** Validated form values -> the body POST /tenancies/move-in expects. */
export function toMoveInPayload(data, { roomId, isExisting }) {
  const common = {
    isExisting,
    room: roomId,
    tenant: toTenantPayload(data),
    rent: data.rent,
    dueDay: data.dueDay,
    noticePeriodDays: data.noticePeriodDays,
    startMeterReading: data.startMeterReading,
  };

  if (!isExisting) {
    const paid = data.depositAmount > 0;
    return {
      ...common,
      startDate: data.startDate,
      deposit: {
        amount: data.depositAmount,
        mode: paid ? data.depositMode : null,
        receivedOn: paid ? data.depositDate : null,
      },
    };
  }

  const sign = { none: 0, owe: 1, advance: -1 }[data.balanceKind];
  return {
    ...common,
    // The server works out their app start from this (rentMonthStart).
    originalMoveInDate: data.originalMoveInDate,
    openingBalance: sign * data.balanceAmount,
    // Paid before the app: only the amount is asked (how and when are optional
    // in the spec, and usually long forgotten).
    deposit: { amount: data.depositAmount, mode: null, receivedOn: null },
  };
}

// ---------- Edit details (PATCH /tenants/:id) ----------

export const editTenantSchema = z.object(tenantFields(false)).superRefine(checkIdProof);

export function editTenantDefaults(tenant) {
  return {
    name: tenant.name,
    phone: tenant.phone,
    occupation: tenant.occupation,
    nativeAddress: tenant.nativeAddress,
    emergencyName: tenant.emergencyContact?.name ?? '',
    emergencyPhone: tenant.emergencyContact?.phone ?? '',
    members: tenant.members.map((m) => ({ ...m, age: String(m.age) })),
    idType: tenant.idProof?.type ?? '',
    idLast4: tenant.idProof?.last4 ?? '',
  };
}

export const toTenantUpdatePayload = toTenantPayload;

// ---------- Edit rent terms ----------

/** Same rules as updateTenancySchema on the server (plus its service checks). */
export function editTermsSchema({ isExisting, hasSubmeter }) {
  const today = todayISO();
  return z
    .object({
      startDate: z
        .string()
        .refine((d) => d !== '', 'Enter the date')
        .refine((d) => d >= addDaysISO(today, -366), 'The date can be at most a year ago')
        .refine(
          (d) => d <= (isExisting ? today : addDaysISO(today, 90)),
          isExisting ? 'The app start date cannot be in the future' : 'The move-in date must be within 90 days',
        ),
      rent: rupeesField('rent', { min: 100 }),
      dueDay: wholeNumber('due day', { min: 1, max: 28 }),
      noticePeriodDays: wholeNumber('notice period', { min: 0, max: 180 }),
      startMeterReading: wholeNumber('meter reading', { min: 0, max: 10_000_000, required: hasSubmeter }),
      balanceKind: z.enum(['none', 'owe', 'advance']),
      balanceAmount: rupeesField('amount', { required: false }),
    })
    .superRefine((data, ctx) => {
      if (isExisting && data.balanceKind !== 'none' && data.balanceAmount <= 0) {
        ctx.addIssue({ code: 'custom', path: ['balanceAmount'], message: 'Enter the amount' });
      }
    });
}

/** The saved terms as form values (text). */
export function editTermsDefaults(tenancy) {
  const balance = tenancy.openingBalance ?? 0;
  return {
    startDate: String(tenancy.startDate).slice(0, 10),
    rent: String(tenancy.rent / 100),
    dueDay: String(tenancy.dueDay),
    noticePeriodDays: String(tenancy.noticePeriodDays ?? 0),
    startMeterReading: tenancy.startMeterReading === null ? '' : String(tenancy.startMeterReading),
    balanceKind: balance > 0 ? 'owe' : balance < 0 ? 'advance' : 'none',
    balanceAmount: balance ? String(Math.abs(balance) / 100) : '',
  };
}

/** Form values -> PATCH body (paise, numbers). Only fields that apply are sent. */
export function toTermsPayload(data, { isExisting, hasSubmeter }) {
  const sign = { none: 0, owe: 1, advance: -1 }[data.balanceKind];
  return {
    startDate: data.startDate,
    rent: data.rent,
    dueDay: data.dueDay,
    noticePeriodDays: data.noticePeriodDays,
    ...(hasSubmeter && { startMeterReading: data.startMeterReading }),
    ...(isExisting && { openingBalance: sign * (data.balanceAmount ?? 0) }),
  };
}

// ---------- Notice ----------
// Same rules as noticeSchema on the server.
export const noticeFormSchema = z
  .object({
    noticeDate: z
      .string()
      .refine((d) => d !== '', 'Enter the date they gave notice')
      .refine((d) => d <= todayISO(), 'The notice date cannot be in the future'),
    lastDate: z.string().refine((d) => d !== '', 'Enter their last day'),
  })
  .refine((v) => v.lastDate >= v.noticeDate, { path: ['lastDate'], message: 'The last day cannot be before the notice date' });

/** Changing a notice starts from its dates; a new one from today + the notice period. */
export function noticeDefaults(tenancy) {
  const noticeDate = tenancy.noticeDate ? tenancy.noticeDate.slice(0, 10) : todayISO();
  return {
    noticeDate,
    lastDate: tenancy.lastDate ? tenancy.lastDate.slice(0, 10) : addDaysISO(noticeDate, tenancy.noticePeriodDays),
  };
}
