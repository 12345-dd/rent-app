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
