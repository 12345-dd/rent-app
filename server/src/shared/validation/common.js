import { z } from 'zod';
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

/** Rejects PATCH bodies with nothing to change. */
export const notEmpty = (data) => Object.keys(data).length > 0;
