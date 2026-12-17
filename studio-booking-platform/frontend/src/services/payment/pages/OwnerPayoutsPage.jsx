import { useState } from 'react';
import { paymentApi } from '@/services/payment/api/paymentApi';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import PageHeader from '@/shared/components/PageHeader';
import Pagination from '@/shared/components/Pagination';
import StatusBadge from '@/shared/components/StatusBadge';
import { useFetch } from '@/shared/hooks/useFetch';
import { formatPrice } from '@/shared/utils/format';

/**
 * Route: /owner/payouts
 * Complete payout history for all studios owned by the caller.
 */
export default function OwnerPayoutsPage() {
  const [page, setPage] = useState(0);

  const { data, loading, error } = useFetch(
    () => paymentApi.getPayouts({ page, size: 20 }),
    [page],
  );

  return (
    <>
      <PageHeader
        title="Payout history"
        subtitle="All captured payments for your studios, newest first."
      />

      <DataState loading={loading} error={error}>
        {data?.content?.length === 0 ? (
          <EmptyState
            title="No payout history yet"
            message="Payouts appear here once a booking payment is captured by Razorpay."
          />
        ) : (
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
                  <th>Captured at</th>
                  <th>Paid out at</th>
                </tr>
              </thead>
              <tbody>
                {data?.content?.map((p) => (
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
                      {p.updatedAt
                        ? new Date(p.updatedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
                        : '—'}
                    </td>
                    <td style={{ fontSize: '0.82rem' }}>
                      {p.payoutAt ? (
                        <span style={{ color: '#2da44e', fontWeight: 600 }}>
                          {new Date(p.payoutAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                        </span>
                      ) : (
                        <span style={{ color: '#cf222e', fontSize: '0.82rem' }}>Pending</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} totalPages={data?.totalPages} onChange={setPage} />
      </DataState>
    </>
  );
}
