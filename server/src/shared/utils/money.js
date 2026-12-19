/**
 * Paise -> "₹6,500.50" (Indian digit grouping), for text the server writes
 * into records, such as a bill line's label. The client formats its own
 * numbers the same way.
 */
export function formatRupees(paise) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}
