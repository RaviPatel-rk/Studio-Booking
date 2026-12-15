import { useMemo, useState } from 'react';
import { bookingApi } from '@/services/booking/api/bookingApi';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import LinkButton from '@/shared/components/LinkButton';
import PageHeader from '@/shared/components/PageHeader';
import StatusBadge from '@/shared/components/StatusBadge';
import { useFetch } from '@/shared/hooks/useFetch';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { DAY_NAMES, formatPrice, formatSlotTime } from '@/shared/utils/format';

const MONTH_FORMAT = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' });

/** "2026-12-05" from a local Date, without going through UTC. */
function dayKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** The six-week grid of a month, starting on Monday. Always 42 days, which is inside the 62 days the API allows. */
function buildGrid(monthStart) {
  const offset = (monthStart.getDay() + 6) % 7; // Monday = 0
  const first = new Date(monthStart.getFullYear(), monthStart.getMonth(), 1 - offset);
  return Array.from({ length: 42 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + i));
}

/**
 * Route: /owner/calendar - the owner's live bookings (held, confirmed, completed) on a month grid.
 * Click a booking to see it and, once a confirmed booking has ended, mark it done.
 * Blocked periods are managed per studio on the schedule page and are not drawn here.
 */
export default function OwnerCalendarPage() {
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedId, setSelectedId] = useState(null);
  const grid = useMemo(() => buildGrid(month), [month]);

  const { data, loading, error, reload } = useFetch(
    () =>
      bookingApi.ownerCalendar({
        from: grid[0].toISOString(),
        to: new Date(grid[41].getFullYear(), grid[41].getMonth(), grid[41].getDate() + 1).toISOString(),
      }),
    [grid],
  );

  // The booking's own date (the studio's clock) decides the cell, not the visitor's timezone.
  const byDay = useMemo(() => {
    const map = {};
    (data || []).forEach((booking) => {
      const key = booking.startTime.slice(0, 10);
      (map[key] ||= []).push(booking);
    });
    return map;
  }, [data]);

  const selected = (data || []).find((booking) => booking.id === selectedId) || null;
  const ended = selected ? new Date(selected.endTime) <= new Date() : false;

  const { submit: markDone, submitting, error: doneError } = useSubmit(async () => {
    await bookingApi.complete(selected.id);
    reload();
  });

  function shift(delta) {
    setSelectedId(null);
    setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1));
  }

  return (
    <>
      <PageHeader title="Calendar" subtitle="Your bookings by day. Block holidays or maintenance on a studio's schedule page.">
        <Button variant="outline" size="sm" onClick={() => shift(-1)}>
          Previous
        </Button>
        <strong>{MONTH_FORMAT.format(month)}</strong>
        <Button variant="outline" size="sm" onClick={() => shift(1)}>
          Next
        </Button>
      </PageHeader>

      <DataState loading={loading} error={error}>
        <div className="calendar">
          {DAY_NAMES.map((name) => (
            <div key={name} className="calendar-head">
              {name.slice(0, 3)}
            </div>
          ))}
          {grid.map((day) => {
            const key = dayKey(day);
            const bookings = byDay[key] || [];
            const outside = day.getMonth() !== month.getMonth();
            return (
              <div key={key} className={outside ? 'calendar-day calendar-outside' : 'calendar-day'}>
                <span className="calendar-date">{day.getDate()}</span>
                {bookings.map((booking) => (
                  <button
                    key={booking.id}
                    type="button"
                    className={`calendar-booking calendar-${booking.status.toLowerCase()}`}
                    title={`${booking.studioName}, ${formatPrice(booking.totalAmount)}`}
                    onClick={() => setSelectedId(booking.id)}
                  >
                    {formatSlotTime(booking.startTime)} {booking.studioName}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
        <p className="field-hint mt-4">
          Colours: <StatusBadge value="HOLD" /> <StatusBadge value="CONFIRMED" /> <StatusBadge value="COMPLETED" />
        </p>

        {selected && (
          <div className="calendar-detail mt-4">
            <h3>
              {selected.studioName} <StatusBadge value={selected.status} />
            </h3>
            <p>
              {formatSlotTime(selected.startTime)} to {formatSlotTime(selected.endTime)} on {selected.startTime.slice(0, 10)}
              {selected.customerName ? `, ${selected.customerName}` : ''}, {formatPrice(selected.totalAmount)}
            </p>
            <Alert type="error" message={doneError} />
            {selected.status === 'CONFIRMED' && !ended && (
              <p className="field-hint">This booking can be marked done once it has ended.</p>
            )}
            <div className="calendar-detail-actions">
              {selected.status === 'CONFIRMED' && ended && (
                <Button size="sm" onClick={() => markDone()} disabled={submitting}>
                  {submitting ? 'Saving...' : 'Mark done'}
                </Button>
              )}
              <LinkButton to="/owner/bookings" variant="outline" size="sm">
                All bookings
              </LinkButton>
              <Button variant="outline" size="sm" onClick={() => setSelectedId(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </DataState>
    </>
  );
}
