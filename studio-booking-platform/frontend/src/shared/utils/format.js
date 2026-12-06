/** "MUSIC_RECORDING" becomes "Music recording". */
export function humanize(value) {
  if (!value) return '';
  const text = String(value).replace(/_/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "just now", "5m ago", "3h ago", "2d ago", then a plain date. For the notification bell. */
export function timeAgo(isoString) {
  if (!isoString) return '';
  const then = new Date(isoString).getTime();
  if (Number.isNaN(then)) return '';
  const seconds = Math.round((Date.now() - then) / 1000);
  if (seconds < 45) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(then).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/** Pass `timeZone` (for example "Asia/Kolkata") to show the time on that clock instead of the visitor's. */
export function formatDateTime(isoString, timeZone) {
  if (!isoString) return '-';
  return new Date(isoString).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone });
}

/** Just the clock time, in the given timezone: "2:00 pm". Matches formatDateTime's 12-hour style. */
export function formatClockTime(isoString, timeZone) {
  if (!isoString) return '';
  return new Date(isoString).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone });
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
