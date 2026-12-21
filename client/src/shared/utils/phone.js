/** Same cleaning as the server: "+91 98765-43210" -> "9876543210". */
export function cleanPhone(value) {
  return value.replace(/[\s()-]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, '');
}

export const MOBILE_PATTERN = /^[6-9]\d{9}$/;

/**
 * What a mobile field keeps while typing: digits only, at most 10.
 * "+91 98765 43210" and "098765 43210", typed or pasted, lose their prefix:
 *  - pasted 12 digits starting with 91, or a typed "+91" once all 12 digits
 *    are in: the 91 is dropped
 *  - while "+91 …" is being typed, the "+" stays so we know a prefix is coming
 *  - a leading 0 goes at once (no mobile number starts with 0)
 * Without a "+", typing stops at 10 digits, so a real number that starts
 * with 91 is never cut.
 */
export function toMobileDigits(value) {
  const digits = value.replace(/\D/g, '');
  const plus = /^\s*\+/.test(value);
  if (digits.startsWith('91') && (digits.length === 12 || (plus && digits.length > 12))) return digits.slice(2, 12);
  if (plus) return `+${digits.slice(0, 12)}`;
  return digits.replace(/^0+/, '').slice(0, 10);
}

/**
 * register() for a mobile field: same as RHF's, but every change is cleaned
 * with toMobileDigits, so the box can never hold more than 10 digits.
 */
export function registerMobile(register, name) {
  const field = register(name);
  return {
    ...field,
    type: 'text',
    inputMode: 'numeric',
    autoComplete: 'off',
    onChange: (event) => {
      event.target.value = toMobileDigits(event.target.value);
      return field.onChange(event);
    },
  };
}

/** "9876543210" -> "98765 43210", easier to read out on a call. */
export function formatPhone(phone) {
  if (!phone) return '';
  return /^\d{10}$/.test(phone) ? `${phone.slice(0, 5)} ${phone.slice(5)}` : phone;
}
