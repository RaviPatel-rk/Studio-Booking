import { useState } from 'react';
import { bookingApi } from '@/services/booking/api/bookingApi';
import { paymentApi } from '@/services/payment/api/paymentApi';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import PageHeader from '@/shared/components/PageHeader';
import Pagination from '@/shared/components/Pagination';
import StatusBadge from '@/shared/components/StatusBadge';
import { useFetch } from '@/shared/hooks/useFetch';
import { formatPrice } from '@/shared/utils/format';

/**
 * Route: /owner/earnings
 *
 * Total earnings come from booking-service (OwnerDashboard.earnings = sum of confirmed +
 * completed booking amounts). That figure is always correct regardless of whether
 * payment came through payment-service or the test-pay button.
 *
 * The detailed transaction list comes from payment-service (payments table). It may be
 * empty for bookings confirmed with test-pay, which is expected.
 */
export default function OwnerEarningsPage() {
  const [page, setPage] = useState(0);

  // Source of truth for the total: booking-service already sums confirmed+completed amounts.
  const { data: dashboard, loading: loadingDash, error: errorDash } = useFetch(
    () => bookingApi.ownerDashboard(),
    [],
  );

  // Detailed payment rows from payment-service (may be empty for test-pay bookings).
  const { data: payments, loading: loadingPay, error: errorPay } = useFetch(
    () => paymentApi.getEarnings({ page, size: 10 }),
    [page],
  );

  const loading = loadingDash || loadingPay;
  const error = errorDash || errorPay;

  // Use booking-service earnings as the primary total.
  // Fall back to payment-service total if dashboard isn't available.
  const totalEarnings = dashboard?.earnings ?? payments?.totalEarnings ?? 0;
  const pendingPayout = payments?.pendingPayout ?? 0;
  const paidOut = payments?.paidOut ?? 0;

  return (
    <>
      <PageHeader title="My Earnings" subtitle="Revenue from confirmed and completed bookings." />

      <DataState loading={loading} error={error}>
        {/* Summary cards */}
        {dashboard && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem',
              marginBottom: '2rem',
            }}
          >
            <SummaryCard
              label="Total earnings"
              value={formatPrice(totalEarnings)}
              note={`${dashboard.completed ?? 0} completed booking${dashboard.completed === 1 ? '' : 's'}`}
              accent="#2da44e"
            />
            <SummaryCard
              label="Upcoming confirmed"
              value={String(dashboard.upcomingConfirmed ?? 0)}
              note="Bookings not yet completed"
              accent="#0969da"
            />
            <SummaryCard
              label="Completed bookings"
              value={String(dashboard.completed ?? 0)}
              note="All time"
              accent="#7c5cd8"
            />
          </div>
        )}

        {/* Payment transaction list from payment-service */}
        {payments?.recent?.length === 0 || !payments?.recent ? (
          <EmptyState
            title="No payment transactions yet"
            message="Payment transaction details appear here once a booking is paid through the payment gateway."
          />
        ) : (
          <>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 600, margin: '0 0 0.75rem', color: '#57606a' }}>
              Payment transactions
            </h3>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Payment ID</th>
                    <th>Booking</th>
                    <th>Total amount</th>
                    <th>Your payout</th>
                    <th>Commission</th>
                    <th>Status</th>
                    <th>Payout date</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.recent.map((p) => (
                    <tr key={p.id}>
                      <td>#{p.id}</td>
                      <td>#{p.bookingId}</td>
                      <td>{formatPrice(p.amount)}</td>
                      <td>
                        <strong style={{ color: '#2da44e' }}>{formatPrice(p.ownerPayout)}</strong>
                      </td>
                      <td style={{ color: '#57606a', fontSize: '0.85rem' }}>
                        {formatPrice(p.commissionAmount)}
                      </td>
                      <td>
                        <StatusBadge value={p.status} />
                      </td>
                      <td style={{ fontSize: '0.82rem', color: '#57606a' }}>
                        {p.payoutAt
                          ? new Date(p.payoutAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
                          : <span style={{ color: '#cf222e' }}>Pending</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} totalPages={Math.ceil((payments?.recent?.length ?? 0) / 10)} onChange={setPage} />
          </>
        )}
      </DataState>
    </>
  );
}

function SummaryCard({ label, value, note, accent }) {
  return (
    <div
      className="card"
      style={{ borderTop: `3px solid ${accent}`, padding: '1.25rem' }}
    >
      <div style={{ fontSize: '0.8rem', color: '#57606a', marginBottom: '0.25rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
        {label}
      </div>
      <div style={{ fontSize: '1.6rem', fontWeight: 700, color: accent, margin: '0.25rem 0' }}>
        {value}
      </div>
      <div style={{ fontSize: '0.78rem', color: '#57606a' }}>{note}</div>
    </div>
  );
}
