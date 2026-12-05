import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { bookingApi } from '@/services/booking/api/bookingApi';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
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
 * Route: /checkout/:bookingId - one page, one button. The slot is already held,
 * so paying is the only step left.
 *
 * TESTING ONLY: "Pay" calls POST /bookings/{id}/test-pay, which confirms without
 * taking money and only answers while app.booking.test-payment-enabled=true.
 * Replace with Razorpay when payment-service exists, and drop testPay.
 */
export default function CheckoutPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { data: booking, loading, error, reload } = useFetch(() => bookingApi.get(bookingId), [bookingId]);
  const countdown = useCountdown(
    booking?.status === 'HOLD' || booking?.status === 'PENDING_PAYMENT' ? booking.holdExpiresAt : null,
  );

  const { submit: cancel, submitting: cancelling, error: cancelError } = useSubmit(async () => {
    await bookingApi.cancel(bookingId);
    reload();
  });

  const { submit: pay, submitting: paying, error: payError } = useSubmit(async () => {
    await bookingApi.testPay(bookingId);
    navigate(`/booking/success/${bookingId}`);
  });

  const expired = booking && booking.status !== 'CONFIRMED' && countdown?.seconds === 0;
  const payable = booking && (booking.status === 'HOLD' || booking.status === 'PENDING_PAYMENT') && !expired;

  return (
    <DataState loading={loading} error={error}>
      {booking && (
        <>
          <div className="page-header">
            <div className="page-header-text">
              <h1>Confirm and pay</h1>
              <p>{booking.studioName}</p>
            </div>
            <StatusBadge value={booking.status} />
          </div>

          {countdown && !expired && (
            <div className="hold-banner">
              <span>This slot is held for you. Finish payment to lock it in.</span>
              <span className="hold-clock">{countdown.text}</span>
            </div>
          )}
          {expired && (
            <Alert type="error" message="The hold ran out and the slot is free again. Pick a slot once more to continue." />
          )}
          {booking.status === 'CANCELLED' && <Alert type="info" message="This booking was cancelled." />}
          {booking.status === 'CONFIRMED' && <Alert type="success" message="This booking is confirmed. See you on set." />}

          <div className="checkout-layout mt-5">
            <div>
              <section className="card">
                <h2 className="card-title">Your shoot</h2>
                <dl className="detail-facts">
                  <dt>Space</dt>
                  <dd>{booking.studioName}</dd>
                  <dt>Starts</dt>
                  <dd>{formatDateTime(booking.startTime, booking.timezone)}</dd>
                  <dt>Ends</dt>
                  <dd>{formatDateTime(booking.endTime, booking.timezone)}</dd>
                </dl>
              </section>

              <section className="card">
                <h2 className="card-title">Payment</h2>
                {payable ? (
                  <>
                    <Alert
                      type="warning"
                      message="Test mode: no money is taken. This button confirms the booking so the flow can be tried end to end."
                    />
                    <Alert type="error" message={cancelError || payError} />
                    <Button block size="lg" disabled={paying || cancelling} onClick={() => pay()}>
                      {paying ? 'Confirming…' : `Pay ${formatPrice(booking.totalAmount)}`}
                    </Button>
                    <div className="pay-methods">
                      <span>Secured by</span>
                      <span className="pay-chip">UPI</span>
                      <span className="pay-chip">CARDS</span>
                      <span className="pay-chip">NETBANKING</span>
                    </div>
                    <div className="row mt-4">
                      <Button variant="ghost" size="sm" disabled={paying || cancelling} onClick={() => cancel()}>
                        {cancelling ? 'Releasing…' : 'Release this slot'}
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className="text-muted" style={{ marginBottom: 0 }}>
                    There is nothing left to pay on this booking.{' '}
                    <Link to="/account/bookings">Go to my bookings</Link>
                  </p>
                )}
              </section>
            </div>

            <aside className="checkout-summary">
              <div className="booking-card">
                <h2 className="card-title">Price</h2>
                <dl style={{ margin: 0 }}>
                  <div className="line-item">
                    <dt>Space hire</dt>
                    <dd>{formatPrice(booking.totalAmount)}</dd>
                  </div>
                  <div className="line-item">
                    <dt>Platform fee</dt>
                    <dd>Included</dd>
                  </div>
                  <div className="line-item line-total">
                    <dt>Total</dt>
                    <dd>{formatPrice(booking.totalAmount)}</dd>
                  </div>
                </dl>

                <div className="assurance">
                  <div className="assurance-title">What happens next</div>
                  <ul className="assurance-list">
                    <li>Booking confirmed instantly</li>
                    <li>Owner gets your shoot details</li>
                    <li>Cancel per the space&apos;s policy</li>
                  </ul>
                </div>
              </div>
            </aside>
          </div>
        </>
      )}
    </DataState>
  );
}
