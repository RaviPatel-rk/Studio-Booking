import { Link, useParams } from 'react-router-dom';
import { bookingApi } from '@/services/booking/api/bookingApi';
import Alert from '@/shared/components/Alert';
import DataState from '@/shared/components/DataState';
import PageHeader from '@/shared/components/PageHeader';
import StatusBadge from '@/shared/components/StatusBadge';
import { useFetch } from '@/shared/hooks/useFetch';
import { formatDateTime, formatPrice } from '@/shared/utils/format';

/** Route: /booking/success/:bookingId - shown after the booking is confirmed. */
export default function BookingSuccessPage() {
  const { bookingId } = useParams();
  const { data: booking, loading, error } = useFetch(() => bookingApi.get(bookingId), [bookingId]);

  return (
    <DataState loading={loading} error={error}>
      {booking && (
        <>
          <PageHeader title="Booking confirmed" subtitle={booking.studioName}>
            <StatusBadge value={booking.status} />
          </PageHeader>

          <div className="card">
            {booking.status === 'CONFIRMED' ? (
              <Alert type="success" message="Your slot is booked." />
            ) : (
              <Alert type="warning" message="This booking is not confirmed yet." />
            )}
            <dl className="detail-facts">
              <dt>Booking</dt>
              <dd>#{booking.id}</dd>
              <dt>When</dt>
              <dd>
                {formatDateTime(booking.startTime, booking.timezone)} to {formatDateTime(booking.endTime, booking.timezone)}
              </dd>
              <dt>Price</dt>
              <dd>{formatPrice(booking.totalAmount)}</dd>
            </dl>
            <div className="row mt-4">
              <Link to={`/account/bookings/${booking.id}`}>Booking details</Link>
              <Link to="/account/bookings">My bookings</Link>
            </div>
          </div>
        </>
      )}
    </DataState>
  );
}
