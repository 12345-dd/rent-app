/**
 * Calendar dates ("2026-12-18") for move-in, deposits and, later, billing.
 *
 * The family is in India, but a server (or Atlas) usually runs in UTC, where
 * "today" starts 5½ hours later. So "today" is always worked out in India's
 * time zone, and a calendar day is stored as midnight UTC of that day, which
 * never shifts to the day before or after when it is read back.
 *
 * ISO strings like "2026-12-18" sort correctly as plain text, so comparing
 * two days is just `a < b`.
 */
export const APP_TIME_ZONE = 'Asia/Kolkata';

const isoFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: APP_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Today's date in India, e.g. "2026-12-18". */
export function todayISO(now = new Date()) {
  return isoFormatter.format(now);
}

/** "2026-12-18" -> Date at 2026-12-18T00:00:00Z (the value stored in MongoDB). */
export function isoToDate(iso) {
  return new Date(`${iso}T00:00:00.000Z`);
}

/** Stored Date -> "2026-12-18". */
export function dateToISO(date) {
  return date.toISOString().slice(0, 10);
}

/** "2026-12-18" + 30 -> "2027-01-17". Negative days go back. */
export function addDaysISO(iso, days) {
  const date = isoToDate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return dateToISO(date);
}

/** True for a real calendar day in YYYY-MM-DD form ("2026-02-30" is false). */
export function isValidISODate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = isoToDate(text);
  return !Number.isNaN(date.getTime()) && dateToISO(date) === text;
}
