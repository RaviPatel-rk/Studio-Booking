import { useCallback, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/services/auth/context/AuthContext';
import { bookingApi } from '@/services/booking/api/bookingApi';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import DatePicker, { formatDateLabel } from '@/shared/components/DatePicker';
import { useClickOutside } from '@/shared/hooks/useClickOutside';
import { useFetch } from '@/shared/hooks/useFetch';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { formatDuration, formatPrice, formatSlotTime } from '@/shared/utils/format';
import { publicStudioApi } from '../api/publicStudioApi';

const MAX_DURATION_MINUTES = 12 * 60;
/** Same limit as the backend (CreateMultiHoldRequest). */
const MAX_SLOTS = 10;

function overlaps(a, b) {
  return new Date(a.startTime) < new Date(b.endTime) && new Date(b.startTime) < new Date(a.endTime);
}

/** Today's date as "YYYY-MM-DD" on the studio's own clock, which is what the backend expects. */
function todayIn(timezone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date());
}

/** Booking lengths the studio allows: from its shortest booking up, in steps of the slot interval. */
function durationOptions(settings) {
  const options = [];
  for (let minutes = settings.minDurationMinutes; minutes <= MAX_DURATION_MINUTES; minutes += settings.slotIntervalMinutes) {
    options.push({ value: minutes, label: formatDuration(minutes) });
  }
  return options;
}

/**
 * The sticky booking card: price, the free slots for one day, and the button
 * that holds the chosen slots. Click a slot to add it, click again to remove it.
 * Slots can come from different days and lengths, up to MAX_SLOTS, as long as they
 * do not overlap. Pressing Book holds them all in one call (all or none) and opens
 * the checkout page, where they are paid together.
 *
 * Date and length are seeded from the ?date= and ?hours= a search carries over,
 * so someone arriving from the landing page lands on the right day already.
 */
export default function AvailabilityPicker({ studio }) {
  const [params] = useSearchParams();
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const searchDate = params.get('date');
  const searchHours = Number(params.get('hours'));

  const [date, setDate] = useState(() => searchDate || todayIn(studio.timezone));
  const [duration, setDuration] = useState(() => {
    const wanted = searchHours * 60;
    const { minDurationMinutes, slotIntervalMinutes } = studio.booking;
    // Only honour a carried-over length if it fits this studio's own grid.
    if (wanted && wanted >= minDurationMinutes && wanted % slotIntervalMinutes === 0) return wanted;
    return minDurationMinutes;
  });
  const [chosen, setChosen] = useState([]); // slots as the availability endpoint returns them
  const [calendarOpen, setCalendarOpen] = useState(false);
  const closeCalendar = useCallback(() => setCalendarOpen(false), []);
  const calendarRef = useClickOutside(calendarOpen, closeCalendar);

  const { data, loading, error } = useFetch(
    () => publicStudioApi.getAvailability(studio.id, { date, durationMinutes: duration }),
    [studio.id, date, duration],
  );

  const total = chosen.reduce((sum, slot) => sum + (slot.price || 0), 0);

  const { submit: bookSlots, submitting: booking, error: bookingError } = useSubmit(async () => {
    if (!isLoggedIn) {
      navigate('/login', { state: { from: location } });
      return;
    }
    const slots = chosen.map(({ startTime, endTime }) => ({ startTime, endTime }));
    const holds = slots.length === 1
      ? [await bookingApi.createHold({ studioId: studio.id, ...slots[0] })]
      : await bookingApi.createHolds({ studioId: studio.id, slots });
    navigate(`/checkout/${holds.map((hold) => hold.id).join(',')}`);
  });

  function toggle(slot) {
    setChosen((current) =>
      current.some((item) => item.startTime === slot.startTime)
        ? current.filter((item) => item.startTime !== slot.startTime)
        : [...current, slot].sort((a, b) => new Date(a.startTime) - new Date(b.startTime)),
    );
  }

  /** A slot cannot be added when it overlaps one already chosen, or when the limit is reached. */
  function blocked(slot) {
    if (chosen.some((item) => item.startTime === slot.startTime)) return false;
    return chosen.length >= MAX_SLOTS || chosen.some((item) => overlaps(item, slot));
  }

  function changeDate(next) {
    if (!next) return;
    setDate(next);
    setCalendarOpen(false);
  }

  function changeDuration(event) {
    setDuration(Number(event.target.value));
  }

  return (
    <div className="booking-card">
      <div className="booking-price">
        <span className="booking-price-amount">
          {studio.hourlyPrice === null ? 'On request' : formatPrice(studio.hourlyPrice)}
        </span>
        {studio.hourlyPrice !== null && <span className="booking-price-unit">per hour</span>}
      </div>
      <p className="booking-min">
        {formatDuration(studio.booking.minDurationMinutes)} minimum booking
        {studio.booking.bufferMinutes > 0 && ` · ${studio.booking.bufferMinutes} min buffer between shoots`}
      </p>

      <div className="row" style={{ gap: 'var(--space-3)', flexWrap: 'nowrap', marginBottom: 'var(--space-4)' }}>
        <div className="field" style={{ flex: 1, marginBottom: 0, position: 'relative' }} ref={calendarRef}>
          <span className="field-label">Date</span>
          <button
            type="button"
            className="input"
            style={{ textAlign: 'left', cursor: 'pointer' }}
            onClick={() => setCalendarOpen((open) => !open)}
          >
            {formatDateLabel(date) || 'Pick a date'}
          </button>
          {calendarOpen && (
            <div className="sb-pop" style={{ top: 'calc(100% + 8px)' }}>
              <DatePicker value={date} onChange={changeDate} minKey={todayIn(studio.timezone)} />
            </div>
          )}
        </div>
        <label className="field" style={{ flex: 1, marginBottom: 0 }}>
          <span className="field-label">How long</span>
          <select className="input" value={duration} onChange={changeDuration}>
            {durationOptions(studio.booking).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <DataState loading={loading} error={error}>
        {data?.slots.length === 0 ? (
          <p className="text-muted" style={{ fontSize: '0.9rem' }}>
            Nothing free on this date for that length. Try another day or a shorter slot.
          </p>
        ) : (
          <div className="slot-grid">
            {data?.slots.map((slot) => (
              <button
                key={slot.startTime}
                type="button"
                className={chosen.some((item) => item.startTime === slot.startTime) ? 'slot slot-chosen' : 'slot'}
                disabled={blocked(slot)}
                aria-pressed={chosen.some((item) => item.startTime === slot.startTime)}
                onClick={() => toggle(slot)}
              >
                <span>
                  {formatSlotTime(slot.startTime)} to {formatSlotTime(slot.endTime)}
                </span>
                {slot.price !== null && <span className="slot-price">{formatPrice(slot.price)}</span>}
              </button>
            ))}
          </div>
        )}
      </DataState>

      {chosen.length > 0 && (
        <div className="chosen-slots mt-4">
          <div className="chosen-slots-head">
            <strong>
              {chosen.length} {chosen.length === 1 ? 'slot' : 'slots'} selected
            </strong>
            <button type="button" className="link-button" onClick={() => setChosen([])}>
              Clear
            </button>
          </div>
          <ul>
            {chosen.map((slot) => (
              <li key={slot.startTime}>
                <span>
                  {slot.startTime.slice(0, 10)} · {formatSlotTime(slot.startTime)} to {formatSlotTime(slot.endTime)}
                </span>
                <span>
                  {slot.price !== null && formatPrice(slot.price)}{' '}
                  <button type="button" className="link-button" aria-label="Remove slot" onClick={() => toggle(slot)}>
                    ×
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4">
        <Alert type="error" message={bookingError} />
        <Button block size="lg" onClick={() => bookSlots()} disabled={booking || chosen.length === 0}>
          {booking
            ? 'Holding your slots…'
            : chosen.length === 0
              ? 'Select a slot'
              : isLoggedIn
                ? `Book ${chosen.length === 1 ? '' : `${chosen.length} slots `}· ${formatPrice(total)}`
                : 'Log in to book'}
        </Button>
        <p className="booking-note">
          <span>🔒</span>
          <span>Your slots are held while you pay. Nothing is charged until you confirm.</span>
        </p>
      </div>

      <div className="assurance">
        <div className="assurance-title">Book with confidence</div>
        <ul className="assurance-list">
          <li>The rate you see is the rate you pay</li>
          <li>Slot locked the moment you choose it</li>
          <li>Owner details shared as soon as you confirm</li>
        </ul>
      </div>

      <p className="field-hint mt-4">All times are on the studio&apos;s clock ({studio.timezone}).</p>
    </div>
  );
}
