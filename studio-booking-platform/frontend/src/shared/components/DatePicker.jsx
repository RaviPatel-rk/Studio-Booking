import { useMemo, useState } from 'react';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-12-09" without going through UTC, which would shift the day in IST. */
function toKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function fromKey(key) {
  if (!key) return null;
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** "Fri, 12 Dec" - short enough to sit inside a search field. */
export function formatDateLabel(key) {
  const date = fromKey(key);
  if (!date) return '';
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

/**
 * A month grid that writes back a "YYYY-MM-DD" string. Built rather than using
 * <input type="date"> because the native control renders as a dd-mm-yyyy stub
 * with a near-invisible calendar affordance.
 */
export default function DatePicker({ value, onChange, minKey, maxMonths = 8 }) {
  const selected = fromKey(value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const min = fromKey(minKey) || today;

  const [cursor, setCursor] = useState(() => {
    const start = selected || min;
    return new Date(start.getFullYear(), start.getMonth(), 1);
  });

  const limit = new Date(today.getFullYear(), today.getMonth() + maxMonths, 1);

  const cells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    // getDay() is Sunday-first; this calendar starts on Monday.
    const lead = (first.getDay() + 6) % 7;
    return [
      ...Array.from({ length: lead }, () => null),
      ...Array.from({ length: daysInMonth }, (_, i) => new Date(cursor.getFullYear(), cursor.getMonth(), i + 1)),
    ];
  }, [cursor]);

  const canGoBack = cursor > new Date(min.getFullYear(), min.getMonth(), 1);
  const canGoForward = cursor < limit;

  function shift(months) {
    setCursor((current) => new Date(current.getFullYear(), current.getMonth() + months, 1));
  }

  return (
    <div className="calendar">
      <div className="calendar-head">
        <button type="button" className="calendar-nav" onClick={() => shift(-1)} disabled={!canGoBack} aria-label="Previous month">
          ‹
        </button>
        <span className="calendar-month">
          {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
        </span>
        <button type="button" className="calendar-nav" onClick={() => shift(1)} disabled={!canGoForward} aria-label="Next month">
          ›
        </button>
      </div>

      <div className="calendar-grid">
        {WEEKDAYS.map((day, index) => (
          <span key={`${day}${index}`} className="calendar-weekday">
            {day}
          </span>
        ))}
        {cells.map((date, index) => {
          if (!date) return <span key={`blank-${index}`} />;
          const key = toKey(date);
          const disabled = date < min;
          const isSelected = value === key;
          const isToday = toKey(today) === key;
          return (
            <button
              key={key}
              type="button"
              disabled={disabled}
              onClick={() => onChange(isSelected ? '' : key)}
              className={[
                'calendar-day',
                isSelected ? 'is-selected' : '',
                isToday && !isSelected ? 'is-today' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>

      {value && (
        <div className="calendar-foot">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange('')}>
            Clear date
          </button>
        </div>
      )}
    </div>
  );
}
