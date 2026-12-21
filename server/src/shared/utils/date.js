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

// ---------- Months ("2026-12") ----------
// Bills and meter readings belong to a month, written "YYYY-MM". Like ISO
// days, these sort correctly as text, so `a < b` compares two months.

/** The month in India right now, e.g. "2026-12". */
export function currentMonth(now = new Date()) {
  return todayISO(now).slice(0, 7);
}

/** "2026-12-18" -> "2026-12". */
export function monthOfISO(iso) {
  return iso.slice(0, 7);
}

/** "2026-12" + 1 -> "2027-01". */
export function addMonths(month, count) {
  const [year, m] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, m - 1 + count, 1));
  return date.toISOString().slice(0, 7);
}

/** Days in a month: "2026-02" -> 28. */
export function daysInMonth(month) {
  const [year, m] = month.split('-').map(Number);
  return new Date(Date.UTC(year, m, 0)).getUTCDate();
}

/**
 * An existing family's rent month that is running today, from the day they
 * first moved in: living here since 16 Jan 2024, on 21 Dec 2026 -> "2026-12-16"
 * (their months run 16th to 15th); on 10 Dec 2026 -> "2026-11-16". Moved in
 * this calendar month: that day itself. A day the month doesn't have (31st)
 * becomes its last day.
 */
export function rentMonthStart(sinceISO, today = todayISO()) {
  if (monthOfISO(sinceISO) === monthOfISO(today)) return sinceISO;
  const day = Number(sinceISO.slice(8, 10));
  const onDay = (month) => `${month}-${String(Math.min(day, daysInMonth(month))).padStart(2, '0')}`;
  const thisMonth = onDay(monthOfISO(today));
  return thisMonth <= today ? thisMonth : onDay(addMonths(monthOfISO(today), -1));
}

const monthFormatter = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const shortMonthFormatter = new Intl.DateTimeFormat('en-IN', { month: 'short', timeZone: 'UTC' });

/** "2026-12" -> "December 2026". */
export function monthLabel(month) {
  return monthFormatter.format(new Date(`${month}-01T00:00:00Z`));
}

/** "2026-12" -> "Dec". */
export function shortMonthLabel(month) {
  return shortMonthFormatter.format(new Date(`${month}-01T00:00:00Z`));
}
