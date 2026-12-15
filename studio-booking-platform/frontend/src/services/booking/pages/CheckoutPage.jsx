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

const UNPAID = ['HOLD', 'PENDING_PAYMENT'];

/**
 * Route: /checkout/:bookingId - one page, one button. The slots are already held,
 * so paying is the only step left. The id may be one booking ("12") or several held
 * together ("12,13,14"); they are shown, paid and released as a group.
 *
 * TESTING ONLY: "Pay" calls POST /bookings/{id}/test-pay for each booking, which confirms
 * without taking money and only answers while app.booking.test-payment-enabled=true.
 * Replace with Razorpay when payment-service exists, and drop testPay.
 */
export default function CheckoutPage() {
  const { bookingId } = useParams();
  const ids = bookingId.split(',').filter(Boolean);
  const navigate = useNavigate();
  const { data: bookings, loading, error, reload } = useFetch(
    () => Promise.all(ids.map((id) => bookingApi.get(id))),
    [bookingId],
  );

  const open = (bookings || []).filter((b) => UNPAID.includes(b.status));
  // The group runs out when its earliest hold does.
  const earliestExpiry = open.length
    ? open.map((b) => b.holdExpiresAt).sort()[0]
    : null;
  const countdown = useCountdown(earliestExpiry);

  const { submit: cancel, submitting: cancelling, error: cancelError } = useSubmit(async () => {
    for (const booking of open) {
      await bookingApi.cancel(booking.id);
    }
    reload();
  });

  const { submit: pay, submitting: paying, error: payError } = useSubmit(async () => {
    try {
      for (const booking of open) {
        await bookingApi.testPay(booking.id);
      }
    } catch (failure) {
      reload(); // some may already be confirmed: show what the server now says
      throw failure;
    }
    navigate(`/booking/success/${ids.join(',')}`);
  });

  const expired = open.length > 0 && countdown?.seconds === 0;
  const payable = open.length > 0 && !expired;
  const total = (bookings || []).reduce((sum, b) => sum + Number(b.totalAmount), 0);
  const payTotal = open.reduce((sum, b) => sum + Number(b.totalAmount), 0);
  const first = bookings?.[0];
  const many = (bookings || []).length > 1;
  const allConfirmed = bookings?.length > 0 && bookings.every((b) => b.status === 'CONFIRMED');
  const allCancelled = bookings?.length > 0 && bookings.every((b) => b.status === 'CANCELLED');

  return (
    <DataState loading={loading} error={error}>
      {first && (
        <>
          <div className="page-header">
            <div className="page-header-text">
              <h1>Confirm and pay</h1>
              <p>
                {first.studioName}
                {many && ` · ${bookings.length} slots`}
              </p>
            </div>
            {!many && <StatusBadge value={first.status} />}
          </div>

          {countdown && !expired && (
            <div className="hold-banner">
              <span>{many ? 'These slots are held for you.' : 'This slot is held for you.'} Finish payment to lock {many ? 'them' : 'it'} in.</span>
              <span className="hold-clock">{countdown.text}</span>
            </div>
          )}
          {expired && (
            <Alert
              type="error"
              message="The hold ran out and the slots are free again. Pick your slots once more to continue."
            />
          )}
          {allCancelled && <Alert type="info" message={many ? 'These bookings were cancelled.' : 'This booking was cancelled.'} />}
          {allConfirmed && (
            <Alert type="success" message={many ? 'These bookings are confirmed. See you on set.' : 'This booking is confirmed. See you on set.'} />
          )}

          <div className="checkout-layout mt-5">
            <div>
              <section className="card">
                <h2 className="card-title">{many ? 'Your shoots' : 'Your shoot'}</h2>
                {bookings.map((booking) => (
                  <dl key={booking.id} className="detail-facts">
                    <dt>Space</dt>
                    <dd>
                      {booking.studioName}
                      {many && (
                        <>
                          {' '}
                          <StatusBadge value={booking.status} />
                        </>
                      )}
                    </dd>
                    <dt>Starts</dt>
                    <dd>{formatDateTime(booking.startTime, booking.timezone)}</dd>
                    <dt>Ends</dt>
                    <dd>{formatDateTime(booking.endTime, booking.timezone)}</dd>
                    {many && (
                      <>
                        <dt>Price</dt>
                        <dd>{formatPrice(booking.totalAmount)}</dd>
                      </>
                    )}
                  </dl>
                ))}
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
                      {paying ? 'Confirming…' : `Pay ${formatPrice(payTotal)}`}
                    </Button>
                    <div className="pay-methods">
                      <span>Secured by</span>
                      <span className="pay-chip">UPI</span>
                      <span className="pay-chip">CARDS</span>
                      <span className="pay-chip">NETBANKING</span>
                    </div>
                    <div className="row mt-4">
                      <Button variant="ghost" size="sm" disabled={paying || cancelling} onClick={() => cancel()}>
                        {cancelling ? 'Releasing…' : many ? 'Release these slots' : 'Release this slot'}
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className="text-muted" style={{ marginBottom: 0 }}>
                    There is nothing left to pay on {many ? 'these bookings' : 'this booking'}.{' '}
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
                    <dt>{many ? `Space hire (${bookings.length} slots)` : 'Space hire'}</dt>
                    <dd>{formatPrice(total)}</dd>
                  </div>
                  <div className="line-item">
                    <dt>Platform fee</dt>
                    <dd>Included</dd>
                  </div>
                  <div className="line-item line-total">
                    <dt>Total</dt>
                    <dd>{formatPrice(total)}</dd>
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
