import { useState } from 'react';
import { bookingApi } from '@/services/booking/api/bookingApi';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import FormField from '@/shared/components/FormField';
import PageHeader from '@/shared/components/PageHeader';
import Pagination from '@/shared/components/Pagination';
import StatusBadge from '@/shared/components/StatusBadge';
import { useFetch } from '@/shared/hooks/useFetch';
import { formatDateTime, formatPrice } from '@/shared/utils/format';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'HOLD', label: 'Hold' },
  { value: 'PENDING_PAYMENT', label: 'Pending payment' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

/** Route: /admin/bookings - every booking on the platform, newest first, filtered by status or customer id. */
export default function AdminBookingsPage() {
  const [status, setStatus] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [page, setPage] = useState(0);

  const { data, loading, error } = useFetch(
    () => bookingApi.listForAdmin({ status: status || undefined, customerId: customerId || undefined, page, size: 20 }),
    [status, customerId, page],
  );

  return (
    <>
      <PageHeader title="All bookings" subtitle="Every booking across the platform." />

      <div className="row">
        <FormField
          label="Status"
          name="status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(0);
          }}
          options={STATUS_OPTIONS}
          className="filter-field"
        />
        <FormField
          label="Customer id"
          name="customerId"
          type="number"
          min={1}
          value={customerId}
          onChange={(event) => {
            setCustomerId(event.target.value);
            setPage(0);
          }}
          className="filter-field"
        />
      </div>

      <DataState loading={loading} error={error}>
        {data?.content.length === 0 ? (
          <EmptyState title="No bookings" message="Nothing matches these filters." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Studio</th>
                  <th>Customer</th>
                  <th>Owner</th>
                  <th>When</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data?.content.map((booking) => (
                  <tr key={booking.id}>
                    <td>#{booking.id}</td>
                    <td>{booking.studioName}</td>
                    <td>{booking.customerName || `#${booking.customerId}`}</td>
                    <td>{booking.ownerName || `#${booking.ownerId}`}</td>
                    <td>{formatDateTime(booking.startTime, booking.timezone)}</td>
                    <td>{formatPrice(booking.totalAmount)}</td>
                    <td>
                      <StatusBadge value={booking.status} />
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
