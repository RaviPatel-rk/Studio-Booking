import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { bookingApi } from '@/services/booking/api/bookingApi';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import PageHeader from '@/shared/components/PageHeader';
import StatusBadge from '@/shared/components/StatusBadge';
import { useFetch } from '@/shared/hooks/useFetch';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { formatDateTime, formatPrice } from '@/shared/utils/format';

/** "7:05" left until the hold ends. Re-renders every second while a hold is running. */
function useCountdown(isoString) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!isoString) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isoString]);
  if (!isoString) return null;
  const seconds = Math.max(0, Math.floor((new Date(isoString).getTime() - now) / 1000));
  return { seconds, text: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` };
}

/**
 * Route: /checkout/:bookingId - the held slot, its price and the time left.
 * TESTING ONLY: "Pay (test)" confirms the booking without any payment (POST /bookings/{id}/test-pay, which the
 * backend answers only while app.booking.test-payment-enabled=true). When payment-service is built, replace
 * that button with the real payment and remove testPay.
 */
export default function CheckoutPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { data: booking, loading, error, reload } = useFetch(() => bookingApi.get(bookingId), [bookingId]);
  const countdown = useCountdown(booking?.status === 'HOLD' || booking?.status === 'PENDING_PAYMENT' ? booking.holdExpiresAt : null);

  const { submit: cancel, submitting: cancelling, error: cancelError } = useSubmit(async () => {
    await bookingApi.cancel(bookingId);
    reload();
  });

  const { submit: payForTest, submitting: paying, error: payError } = useSubmit(async () => {
    await bookingApi.testPay(bookingId);
    navigate(`/booking/success/${bookingId}`);
  });

  const expired = booking && booking.status !== 'CONFIRMED' && countdown?.seconds === 0;

  return (
    <DataState loading={loading} error={error}>
      {booking && (
        <>
          <PageHeader title="Checkout" subtitle={booking.studioName}>
            <StatusBadge value={booking.status} />
          </PageHeader>

          <div className="card">
            <dl className="detail-facts">
              <dt>When</dt>
              <dd>
                {formatDateTime(booking.startTime, booking.timezone)} to {formatDateTime(booking.endTime, booking.timezone)}
              </dd>
              <dt>Price</dt>
              <dd>{formatPrice(booking.totalAmount)}</dd>
            </dl>

            {countdown && !expired && (
              <Alert type="warning" message={`This slot is held for you for ${countdown.text} more.`} />
            )}
            {expired && <Alert type="error" message="The hold has run out and the slot is free again. Go back and pick a slot again." />}
            {booking.status === 'CANCELLED' && <Alert type="info" message="This booking is cancelled." />}
            {booking.status === 'CONFIRMED' && <Alert type="success" message="This booking is confirmed." />}
            {booking.status === 'HOLD' && !expired && (
              <Alert type="info" message="Test mode: no real payment is taken. The Pay button just confirms the booking." />
            )}

            <Alert type="error" message={cancelError || payError} />
            <div className="row mt-4">
              {(booking.status === 'HOLD' || booking.status === 'PENDING_PAYMENT') && !expired && (
                <>
                  <Button disabled={paying || cancelling} onClick={() => payForTest()}>
                    {paying ? 'Confirming...' : `Pay ${formatPrice(booking.totalAmount)} (test)`}
                  </Button>
                  <Button variant="outline" disabled={paying || cancelling} onClick={() => cancel()}>
                    {cancelling ? 'Cancelling...' : 'Cancel this hold'}
                  </Button>
                </>
              )}
              <Link to="/account/bookings">My bookings</Link>
            </div>
          </div>
        </>
      )}
    </DataState>
  );
}
