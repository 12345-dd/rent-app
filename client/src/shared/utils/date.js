import dayjs from 'dayjs';

/** "Good morning" / "Good afternoon" / "Good evening", by the device's clock. */
export function greeting(now = dayjs()) {
  const hour = now.hour();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** e.g. "Friday, 18 December 2026" */
export function formatLongDate(date = dayjs()) {
  return dayjs(date).format('dddd, D MMMM YYYY');
}

/** Today on this device, as "2026-12-18" (the format of <input type="date">). */
export function todayISO() {
  return dayjs().format('YYYY-MM-DD');
}

/** "2026-12-18" + 30 -> "2027-01-17". */
export function addDaysISO(iso, days) {
  return dayjs(iso).add(days, 'day').format('YYYY-MM-DD');
}

/**
 * A calendar day from the API ("2026-12-18T00:00:00.000Z") -> "18 Dec 2026".
 * Only the date part is used, so the day never shifts with the time zone.
 */
export function formatDay(value, format = 'D MMM YYYY') {
  if (!value) return '—';
  return dayjs(String(value).slice(0, 10)).format(format);
}

/** This month on this device, as "2026-12" (the format of <input type="month">). */
export function currentMonth() {
  return dayjs().format('YYYY-MM');
}

/** Last month on this device, e.g. "2026-11" in December: the latest month that can be billed. */
export function lastMonth() {
  return dayjs().subtract(1, 'month').format('YYYY-MM');
}

/** "2026-12" -> "December 2026". */
export function formatMonth(month) {
  return dayjs(`${month}-01`).format('MMMM YYYY');
}

/** "2026-11" + 1 -> "2026-12"; negative goes back. */
export function addMonthsTo(month, count) {
  return dayjs(`${month}-01`).add(count, 'month').format('YYYY-MM');
}

/** "2026-11" -> "November". */
export function monthName(month) {
  return dayjs(`${month}-01`).format('MMMM');
}

/**
 * Same rule as the server (shared/utils/date.js): an existing family's rent
 * month running today, from the day they moved in. Living here since
 * 16 Jan 2024, on 21 Dec 2026 -> "2026-12-16"; on 10 Dec -> "2026-11-16".
 * Moved in this month: that day itself.
 */
export function rentMonthStart(sinceISO, today = todayISO()) {
  if (sinceISO.slice(0, 7) === today.slice(0, 7)) return sinceISO;
  const day = Number(sinceISO.slice(8, 10));
  const onDay = (month) => dayjs(`${month}-01`).date(Math.min(day, dayjs(`${month}-01`).daysInMonth())).format('YYYY-MM-DD');
  const thisMonth = onDay(today.slice(0, 7));
  return thisMonth <= today ? thisMonth : onDay(addMonthsTo(today.slice(0, 7), -1));
}
