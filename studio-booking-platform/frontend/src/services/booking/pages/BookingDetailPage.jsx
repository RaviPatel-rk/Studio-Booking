import { Link, useParams } from 'react-router-dom';
import { bookingApi } from '@/services/booking/api/bookingApi';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import PageHeader from '@/shared/components/PageHeader';
import StatusBadge from '@/shared/components/StatusBadge';
import { useFetch } from '@/shared/hooks/useFetch';
import { useSubmit } from '@/shared/hooks/useSubmit';
import { formatDateTime, formatDuration, formatPrice, humanize } from '@/shared/utils/format';

/**
 * Route: /account/bookings/:id - one booking with its status and price, a cancel button while it can be cancelled
 * (with what would be refunded), and the invoice once it is confirmed.
 */
export default function BookingDetailPage() {
  const { id } = useParams();
  const { data: booking, loading, error, reload } = useFetch(() => bookingApi.get(id), [id]);

  const { submit: cancel, submitting: cancelling, error: cancelError } = useSubmit(async () => {
    await bookingApi.cancel(id);
    reload();
  });

  const cancellable =
    booking &&
    ['HOLD', 'PENDING_PAYMENT', 'CONFIRMED'].includes(booking.status) &&
    new Date(booking.startTime).getTime() > Date.now();
  const hasInvoice = booking && ['CONFIRMED', 'COMPLETED'].includes(booking.status);

  return (
    <DataState loading={loading} error={error}>
      {booking && (
        <>
          <PageHeader title={`Booking #${booking.id}`} subtitle={booking.studioName}>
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
              <dt>Booked on</dt>
              <dd>{formatDateTime(booking.createdAt, booking.timezone)}</dd>
              {booking.status === 'CANCELLED' && (
                <>
                  <dt>Cancelled</dt>
                  <dd>
                    {formatDateTime(booking.cancelledAt, booking.timezone)} by {humanize(booking.cancelledBy)}
                    {booking.cancelReason ? `: ${booking.cancelReason}` : ''}
                  </dd>
                </>
              )}
            </dl>

            {cancellable && booking.status === 'CONFIRMED' && <RefundNotice bookingId={booking.id} />}

            <Alert type="error" message={cancelError} />
            <div className="row mt-4">
              {booking.status === 'HOLD' && (
                <Link to={`/checkout/${booking.id}`}>Go to checkout</Link>
              )}
              {cancellable && (
                <Button variant="danger" disabled={cancelling} onClick={() => cancel()}>
                  {cancelling ? 'Cancelling...' : 'Cancel booking'}
                </Button>
              )}
              <Link to="/account/bookings">Back to my bookings</Link>
            </div>
          </div>

          {hasInvoice && <InvoiceCard bookingId={booking.id} />}
        </>
      )}
    </DataState>
  );
}

/** What cancelling now would refund. Informational: refunds are not paid out automatically yet. */
function RefundNotice({ bookingId }) {
  const { data } = useFetch(() => bookingApi.cancellationPreview(bookingId).catch(() => null), [bookingId]);
  if (!data) return null;
  return (
    <div className="refund-notice mt-4">
      <strong>
        Cancelling now: {data.refundPercent}% refund ({formatPrice(data.refundAmount)})
      </strong>
      <p className="field-hint">{data.policy}</p>
    </div>
  );
}

/** The receipt. `window.print()` gives a paper or PDF copy without any extra library. */
function InvoiceCard({ bookingId }) {
  const { data: invoice, loading, error } = useFetch(() => bookingApi.getInvoice(bookingId), [bookingId]);

  return (
    <div className="card invoice mt-5">
      <h2 className="card-title">Invoice</h2>
      <DataState loading={loading} error={error}>
        {invoice && (
          <>
            <dl className="detail-facts">
              <dt>Invoice no.</dt>
              <dd>{invoice.invoiceNumber}</dd>
              <dt>Issued</dt>
              <dd>{formatDateTime(invoice.issuedAt, invoice.timezone)}</dd>
              <dt>Billed to</dt>
              <dd>{invoice.customerName || '-'}</dd>
              <dt>Studio</dt>
              <dd>
                {invoice.studioName}
                {invoice.ownerName ? ` (${invoice.ownerName})` : ''}
              </dd>
              <dt>Session</dt>
              <dd>
                {formatDateTime(invoice.startTime, invoice.timezone)} to {formatDateTime(invoice.endTime, invoice.timezone)}
                {' '}({formatDuration(invoice.durationMinutes)})
              </dd>
              <dt>Total</dt>
              <dd>
                <strong>{formatPrice(invoice.totalAmount)}</strong>
              </dd>
            </dl>
            <div className="row mt-4 no-print">
              <Button variant="outline" onClick={() => window.print()}>
                Print or save as PDF
              </Button>
            </div>
          </>
        )}
      </DataState>
    </div>
  );
}
