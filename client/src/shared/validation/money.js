import { z } from 'zod';
import { parseRupees } from '../utils/money';

/**
 * A form field where the user types rupees ("6500.50"); after validation the
 * form receives paise (650050), which is what the API expects.
 *
 *   rent: rupeesField('rent', { min: 100 })         // required, at least ₹1
 *   deposit: rupeesField('deposit', { required: false })  // empty -> 0
 */
export function rupeesField(label, { required = true, min = 0 } = {}) {
  return z.string().transform((value, ctx) => {
    const text = value.trim();
    if (text === '') {
      if (!required) return 0;
      ctx.addIssue({ code: 'custom', message: `Enter the ${label}` });
      return z.NEVER;
    }
    const paise = parseRupees(text);
    if (paise === null) {
      ctx.addIssue({ code: 'custom', message: 'Enter an amount like 6500 or 6500.50' });
      return z.NEVER;
    }
    if (paise < min) {
      ctx.addIssue({ code: 'custom', message: `The ${label} must be at least ₹${min / 100}` });
      return z.NEVER;
    }
    return paise;
  });
}
