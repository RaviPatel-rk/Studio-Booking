import { useState } from 'react';
import { paymentApi } from '@/services/payment/api/paymentApi';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import FormField from '@/shared/components/FormField';
import PageHeader from '@/shared/components/PageHeader';
import Pagination from '@/shared/components/Pagination';
import StatusBadge from '@/shared/components/StatusBadge';
import { useFetch } from '@/shared/hooks/useFetch';
import { formatPrice, formatDateTime } from '@/shared/utils/format';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'CREATED', label: 'Created' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CAPTURED', label: 'Captured' },
  { value: 'REFUNDED', label: 'Refunded' },
  { value: 'FAILED', label: 'Failed' },
];

/** Route: /admin/payments - all payment attempts across the platform. */
export default function AdminPaymentsPage() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);

  const { data, loading, error } = useFetch(
    () => paymentApi.listForAdmin({ status: status || undefined, page, size: 20 }),
    [status, page],
  );

  return (
    <>
      <PageHeader title="Payments" subtitle="All payment attempts across the platform." />

      <div className="row">
        <FormField
          label="Status"
          name="status"
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(0); }}
          options={STATUS_OPTIONS}
          className="filter-field"
        />
      </div>

      <DataState loading={loading} error={error}>
        {data?.content?.length === 0 ? (
          <EmptyState title="No payments" message="Nothing matches these filters." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Booking</th>
                  <th>Razorpay Order</th>
                  <th>Razorpay Payment</th>
                  <th>Amount</th>
                  <th>Commission</th>
                  <th>Owner Payout</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {data?.content?.map((p) => (
                  <tr key={p.id}>
                    <td>#{p.id}</td>
                    <td>#{p.bookingId}</td>
                    <td style={{ fontSize: '0.78rem', fontFamily: 'monospace' }}>
                      {p.razorpayOrderId || '—'}
                    </td>
                    <td style={{ fontSize: '0.78rem', fontFamily: 'monospace' }}>
                      {p.razorpayPaymentId || '—'}
                    </td>
                    <td>{formatPrice(p.amount)}</td>
                    <td>{formatPrice(p.commissionAmount)}</td>
                    <td>{formatPrice(p.ownerPayout)}</td>
                    <td>
                      <StatusBadge value={p.status} />
                    </td>
                    <td style={{ fontSize: '0.82rem' }}>
                      {p.createdAt ? new Date(p.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—'}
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
