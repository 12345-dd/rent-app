import { z } from 'zod';
import { isValidISODate } from '../utils/date.js';
import { collapseSpaces } from '../utils/text.js';

/** A MongoDB id in a URL or body, e.g. "665f1c2e9b1e8a3d4c5b6a7f". */
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

/** `{ id }` URL params, used as validate(idParams, 'params'). */
export const idParams = z.object({ id: objectId });

/**
 * Money in paise (₹6,500.50 -> 650050). Whole numbers only, so there are no
 * floating-point rounding errors; the client converts rupees to paise.
 * Upper limit ₹1 crore to catch typos such as an extra zero.
 */
export const paise = (label) =>
  z
    .number({ error: `${label} is required` })
    .int(`${label} must be a whole number of paise`)
    .min(0, `${label} cannot be negative`)
    .max(1_00_00_000_00, `${label} is too large`);

/** Required text: trimmed, repeated spaces collapsed, length-checked. */
export const text = (label, { min = 1, max }) =>
  z
    .string({ error: `${label} is required` })
    .transform(collapseSpaces)
    .pipe(
      z
        .string()
        .min(min, min === 1 ? `${label} is required` : `${label} must be at least ${min} characters`)
        .max(max, `${label} must be at most ${max} characters`),
    );

/** Optional text: same cleaning, and an empty value is stored as ''. */
export const optionalText = (label, { max }) =>
  z
    .string()
    .transform(collapseSpaces)
    .pipe(z.string().max(max, `${label} must be at most ${max} characters`));

/**
 * Money that can go either way, e.g. an opening balance:
 * positive = the tenant owes, negative = they paid in advance.
 */
export const signedPaise = (label) =>
  z
    .number({ error: `${label} is required` })
    .int(`${label} must be a whole number of paise`)
    .min(-1_00_00_000_00, `${label} is too large`)
    .max(1_00_00_000_00, `${label} is too large`);

/** A calendar day as "YYYY-MM-DD" (a real date: "2026-02-30" is rejected). */
export const isoDate = (label) =>
  z
    .string({ error: `${label} is required` })
    .refine(isValidISODate, `${label} must be a valid date (YYYY-MM-DD)`);

/**
 * Indian mobile number. Spaces, dashes and a leading +91 / 0 are removed,
 * so "+91 98765-43210" is stored as "9876543210".
 */
const MOBILE = /^[6-9]\d{9}$/;
const cleanPhone = (value) => value.replace(/[\s()-]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, '');

export const phone = (label) =>
  z
    .string({ error: `${label} is required` })
    .transform(cleanPhone)
    .pipe(z.string().regex(MOBILE, `${label} must be a 10-digit mobile number`));

/** Same as phone(), but '' (not given) is allowed. */
export const optionalPhone = (label) =>
  z
    .string()
    .transform(cleanPhone)
    .pipe(z.union([z.literal(''), z.string().regex(MOBILE, `${label} must be a 10-digit mobile number`)]));

/** Rejects PATCH bodies with nothing to change. */
export const notEmpty = (data) => Object.keys(data).length > 0;

/** A month as "YYYY-MM", e.g. "2026-12". */
export const month = (label) =>
  z
    .string({ error: `${label} is required` })
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, `${label} must look like 2026-12`);
