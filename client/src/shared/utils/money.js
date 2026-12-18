/**
 * Money is stored and sent as whole paise (₹6,500.50 -> 650050) so there are
 * no floating-point rounding errors. Convert only at the edges:
 * when the user types an amount, and when we show one.
 */

/**
 * "6,500.50" -> 650050, "6500" -> 650000, "abc" / "1.234" -> null.
 * Parsed as text, not with parseFloat, because 0.1 + 0.2 !== 0.3 in JavaScript.
 */
export function parseRupees(text) {
  const clean = String(text).replace(/[,\s₹]/g, '');
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(clean);
  if (!match) return null;
  const [, whole, fraction = ''] = match;
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

/** 650050 -> "6500.50", 650000 -> "6500": the value put back into a form input. */
export function paiseToInput(paise) {
  const whole = Math.floor(paise / 100);
  const fraction = paise % 100;
  return fraction ? `${whole}.${String(fraction).padStart(2, '0')}` : String(whole);
}

/** 650050 -> "₹6,500.50", 650000 -> "₹6,500" (Indian digit grouping: ₹1,25,000). */
export function formatRupees(paise) {
  const hasFraction = paise % 100 !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}
