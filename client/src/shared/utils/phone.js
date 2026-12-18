/** Same cleaning as the server: "+91 98765-43210" -> "9876543210". */
export function cleanPhone(value) {
  return value.replace(/[\s()-]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, '');
}

export const MOBILE_PATTERN = /^[6-9]\d{9}$/;

/** "9876543210" -> "98765 43210", easier to read out on a call. */
export function formatPhone(phone) {
  if (!phone) return '';
  return /^\d{10}$/.test(phone) ? `${phone.slice(0, 5)} ${phone.slice(5)}` : phone;
}
