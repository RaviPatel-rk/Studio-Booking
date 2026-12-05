import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/services/auth/context/AuthContext';
import { bookingApi } from '@/services/booking/api/bookingApi';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import FormField from '@/shared/components/FormField';
import { useFetch } from '@/shared/hooks/useFetch';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { formatDuration, formatPrice, formatSlotTime } from '@/shared/utils/format';
import { publicStudioApi } from '../api/publicStudioApi';

const MAX_DURATION_MINUTES = 8 * 60;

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
 * Shows the free slots of one studio for a chosen day and length, and books the chosen one.
 * `studio` is the public StudioDetail. "Book this slot" asks booking-service for a short hold and opens the
 * checkout page. A visitor who is not logged in is sent to the login page and brought back here.
 */
export default function AvailabilityPicker({ studio }) {
  const [date, setDate] = useState(() => todayIn(studio.timezone));
  const [duration, setDuration] = useState(studio.booking.minDurationMinutes);
  const [chosenStart, setChosenStart] = useState('');
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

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

  function changeDate(event) {
    setDate(event.target.value);
    setChosenStart('');
  }

  function changeDuration(event) {
    setDuration(Number(event.target.value));
    setChosenStart('');
  }

  return (
    <div className="card">
      <h3 className="card-title">Check availability</h3>
      <FormField label="Date" name="availabilityDate" type="date" value={date} min={todayIn(studio.timezone)} onChange={changeDate} />
      <FormField
        label="How long"
        name="availabilityDuration"
        value={duration}
        onChange={changeDuration}
        options={durationOptions(studio.booking)}
      />

      <DataState loading={loading} error={error}>
        {data?.slots.length === 0 ? (
          <p className="text-muted">No free slots on this day. Try another date or a shorter booking.</p>
        ) : (
          <div className="slot-grid">
            {data?.slots.map((slot) => (
              <button
                key={slot.startTime}
                type="button"
                className={chosenStart === slot.startTime ? 'slot slot-chosen' : 'slot'}
                onClick={() => setChosenStart(slot.startTime)}
              >
                {formatSlotTime(slot.startTime)} - {formatSlotTime(slot.endTime)}
                {slot.price !== null && <span className="slot-price">{formatPrice(slot.price)}</span>}
              </button>
            ))}
          </div>
        )}
      </DataState>

      {chosenSlot && (
        <div className="mt-4">
          <Alert type="error" message={bookingError} />
          <Button block onClick={() => bookSlot()} disabled={booking}>
            {booking
              ? 'Reserving...'
              : `${isLoggedIn ? 'Book' : 'Log in to book'} ${formatSlotTime(chosenSlot.startTime)} - ${formatSlotTime(chosenSlot.endTime)}`}
          </Button>
          <p className="field-hint mt-2">The slot is held for a few minutes while you check out.</p>
        </div>
      )}

      <p className="field-hint mt-4">Times are in the studio's timezone ({studio.timezone}).</p>
    </div>
  );
}
