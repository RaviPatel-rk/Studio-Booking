import { useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingApi } from '@/services/booking/api/bookingApi';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import PageHeader from '@/shared/components/PageHeader';
import Pagination from '@/shared/components/Pagination';
import StatusBadge from '@/shared/components/StatusBadge';
import { useFetch } from '@/shared/hooks/useFetch';
import { formatDateTime, formatPrice } from '@/shared/utils/format';

/** Route: /account/bookings - the customer's booking history, newest first. */
export default function MyBookingsPage() {
  const [page, setPage] = useState(0);
  const { data, loading, error } = useFetch(() => bookingApi.listMine({ page, size: 10 }), [page]);

  return (
    <>
      <PageHeader title="My bookings" subtitle="Upcoming and past bookings." />
      <DataState loading={loading} error={error}>
        {data?.content.length === 0 ? (
          <EmptyState title="No bookings yet" message="Pick a studio and a free slot to make your first booking.">
            <Link to="/">Find a studio</Link>
          </EmptyState>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Studio</th>
                    <th>When</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data?.content.map((booking) => (
                    <tr key={booking.id}>
                      <td>{booking.studioName}</td>
                      <td>{formatDateTime(booking.startTime, booking.timezone)}</td>
                      <td>{formatPrice(booking.totalAmount)}</td>
                      <td>
                        <StatusBadge value={booking.status} />
                      </td>
                      <td>
                        <Link to={`/account/bookings/${booking.id}`}>Details</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} totalPages={data?.totalPages} onChange={setPage} />
          </>
        )}
      </DataState>
    </>
  );
}
