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
 * that holds a slot. Picking a slot and pressing Book is two clicks; payment on
 * the checkout page is the third.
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
  const [chosenStart, setChosenStart] = useState('');
  const [calendarOpen, setCalendarOpen] = useState(false);
  const closeCalendar = useCallback(() => setCalendarOpen(false), []);
  const calendarRef = useClickOutside(calendarOpen, closeCalendar);

  const { data, loading, error } = useFetch(
    () => publicStudioApi.getAvailability(studio.id, { date, durationMinutes: duration }),
    [studio.id, date, duration],
  );

  const chosenSlot = data?.slots.find((slot) => slot.startTime === chosenStart);

  const { submit: bookSlot, submitting: booking, error: bookingError } = useSubmit(async () => {
    if (!isLoggedIn) {
      navigate('/login', { state: { from: location } });
      return;
    }
    const hold = await bookingApi.createHold({
      studioId: studio.id,
      startTime: chosenSlot.startTime,
      endTime: chosenSlot.endTime,
    });
    navigate(`/checkout/${hold.id}`);
  });

  function changeDate(next) {
    if (!next) return;
    setDate(next);
    setChosenStart('');
    setCalendarOpen(false);
  }

  function changeDuration(event) {
    setDuration(Number(event.target.value));
    setChosenStart('');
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
                className={chosenStart === slot.startTime ? 'slot slot-chosen' : 'slot'}
                onClick={() => setChosenStart(slot.startTime)}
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

      <div className="mt-4">
        <Alert type="error" message={bookingError} />
        <Button block size="lg" onClick={() => bookSlot()} disabled={booking || !chosenSlot}>
          {booking
            ? 'Holding your slot…'
            : !chosenSlot
              ? 'Select a slot'
              : isLoggedIn
                ? `Book · ${formatPrice(chosenSlot.price)}`
                : 'Log in to book'}
        </Button>
        <p className="booking-note">
          <span>🔒</span>
          <span>Your slot is held while you pay. Nothing is charged until you confirm.</span>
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
