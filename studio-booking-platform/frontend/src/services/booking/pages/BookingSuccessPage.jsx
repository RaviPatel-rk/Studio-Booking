import { Link, useParams } from 'react-router-dom';
import { bookingApi } from '@/services/booking/api/bookingApi';
import Alert from '@/shared/components/Alert';
import DataState from '@/shared/components/DataState';
import PageHeader from '@/shared/components/PageHeader';
import StatusBadge from '@/shared/components/StatusBadge';
import { useFetch } from '@/shared/hooks/useFetch';
import { formatDateTime, formatPrice } from '@/shared/utils/format';

/** Route: /booking/success/:bookingId - shown after payment. The id may be several ("12,13") for a multi-slot booking. */
export default function BookingSuccessPage() {
  const { bookingId } = useParams();
  const ids = bookingId.split(',').filter(Boolean);
  const { data: bookings, loading, error } = useFetch(
    () => Promise.all(ids.map((id) => bookingApi.get(id))),
    [bookingId],
  );

  const many = (bookings || []).length > 1;
  const allConfirmed = bookings?.length > 0 && bookings.every((b) => b.status === 'CONFIRMED');
  const total = (bookings || []).reduce((sum, b) => sum + Number(b.totalAmount), 0);

  return (
    <DataState loading={loading} error={error}>
      {bookings?.length > 0 && (
        <>
          <PageHeader title={many ? 'Bookings confirmed' : 'Booking confirmed'} subtitle={bookings[0].studioName}>
            {!many && <StatusBadge value={bookings[0].status} />}
          </PageHeader>

          <div className="card">
            {allConfirmed ? (
              <Alert type="success" message={many ? `Your ${bookings.length} slots are booked.` : 'Your slot is booked.'} />
            ) : (
              <Alert type="warning" message={many ? 'Some of these bookings are not confirmed yet.' : 'This booking is not confirmed yet.'} />
            )}
            {bookings.map((booking) => (
              <dl key={booking.id} className="detail-facts">
                <dt>Booking</dt>
                <dd>
                  #{booking.id}
                  {many && (
                    <>
                      {' '}
                      <StatusBadge value={booking.status} />
                    </>
                  )}
                </dd>
                <dt>When</dt>
                <dd>
                  {formatDateTime(booking.startTime, booking.timezone)} to {formatDateTime(booking.endTime, booking.timezone)}
                </dd>
                <dt>Price</dt>
                <dd>{formatPrice(booking.totalAmount)}</dd>
                {many && (
                  <>
                    <dt>Details</dt>
                    <dd>
                      <Link to={`/account/bookings/${booking.id}`}>Booking details</Link>
                    </dd>
                  </>
                )}
              </dl>
            ))}
            {many && (
              <p>
                <strong>Total: {formatPrice(total)}</strong>
              </p>
            )}
            <div className="row mt-4">
              {!many && <Link to={`/account/bookings/${bookings[0].id}`}>Booking details</Link>}
              <Link to="/account/bookings">My bookings</Link>
            </div>
          </div>
        </>
      )}
    </DataState>
  );
}
