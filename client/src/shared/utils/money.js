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

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

/** 0–99 in words: 45 -> "Forty Five". */
function twoDigits(n) {
  if (n < 20) return ONES[n];
  return [TENS[Math.floor(n / 10)], ONES[n % 10]].filter(Boolean).join(' ');
}

/** 0–999 in words: 305 -> "Three Hundred Five". */
function threeDigits(n) {
  const hundreds = Math.floor(n / 100);
  return [hundreds ? `${ONES[hundreds]} Hundred` : '', twoDigits(n % 100)].filter(Boolean).join(' ');
}

/** A whole number in words, the Indian way: 125000 -> "One Lakh Twenty Five Thousand". */
function numberInWords(n) {
  if (n === 0) return 'Zero';
  const parts = [];
  const crore = Math.floor(n / 1_00_00_000);
  const lakh = Math.floor((n / 1_00_000) % 100);
  const thousand = Math.floor((n / 1000) % 100);
  const rest = n % 1000;
  if (crore) parts.push(`${numberInWords(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));
  return parts.join(' ');
}

/**
 * Amount in words, as printed on Indian bills:
 * 1234550 -> "Rupees Twelve Thousand Three Hundred Forty Five and Fifty Paise Only".
 */
export function rupeesInWords(paise) {
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  const words = `Rupees ${numberInWords(rupees)}`;
  return rest ? `${words} and ${twoDigits(rest)} Paise Only` : `${words} Only`;
}

const compactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  notation: 'compact',
  maximumFractionDigits: 1,
});

/** Short amounts for chart axes: 1250000 paise -> "₹12.5K", 15000000 -> "₹1.5L". */
export function formatRupeesShort(paise) {
  return compactFormatter.format(paise / 100);
}
