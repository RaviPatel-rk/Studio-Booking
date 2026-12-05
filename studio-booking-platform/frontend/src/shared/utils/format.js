/** "MUSIC_RECORDING" becomes "Music recording". */
export function humanize(value) {
  if (!value) return '';
  const text = String(value).replace(/_/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Pass `timeZone` (for example "Asia/Kolkata") to show the time on that clock instead of the visitor's. */
export function formatDateTime(isoString, timeZone) {
  if (!isoString) return '-';
  return new Date(isoString).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone });
}

/** Joins the parts that exist: formatLocation('Noida', null, 'UP') gives "Noida, UP". */
export function formatLocation(...parts) {
  return parts.filter(Boolean).join(', ');
}

/** Index 0 is day 1, because the backend numbers weekdays 1 = Monday ... 7 = Sunday. */
export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Rupees: 1500 becomes "₹1,500.00". Shows "-" when there is no price. */
export function formatPrice(amount) {
  if (amount === null || amount === undefined) return '-';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
}

/** The backend sends times as "09:00:00"; people read "09:00". */
export function formatTime(time) {
  return time ? time.slice(0, 5) : '';
}

/**
 * A slot time such as "2026-12-07T10:00:00+05:30" keeps the studio's own clock time in its text,
 * so we read the hour and minute from the text instead of converting to the visitor's timezone.
 */
export function formatSlotTime(offsetDateTime) {
  return offsetDateTime ? offsetDateTime.slice(11, 16) : '';
}

/** 90 becomes "1 h 30 min". */
export function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  if (rest === 0) return `${hours} h`;
  return `${hours} h ${rest} min`;
}
