import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { bookingApi } from '@/services/booking/api/bookingApi';
import { getErrorMessage } from '@/shared/api/apiError';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import PageHeader from '@/shared/components/PageHeader';
import Pagination from '@/shared/components/Pagination';
import StatusBadge from '@/shared/components/StatusBadge';
import { useFetch } from '@/shared/hooks/useFetch';
import { formatClockTime, formatDateTime, formatPrice } from '@/shared/utils/format';

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

/**
 * Route: /owner/bookings - the bookings taken on this owner's studios, newest first.
 *
 * The notification bell links here with ?focus=<id> when an alert is opened, so the row that was just booked or
 * cancelled is scrolled to and highlighted. Status comes from the URL too, so a filtered view can be linked.
 */
export default function OwnerBookingsPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const focusId = Number(params.get('focus')) || null;

  const [page, setPage] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  const { data, loading, error } = useFetch(
    () => bookingApi.listForOwner({ page, size: 10, status: status || undefined }),
    [page, status, refreshKey],
  );

  // Walk to the page the focused booking is on. The list is sorted by start
  // time, not by how recently it was booked, so an alert can point at a row on
  // any page. When the current page does not hold it and there is another page,
  // advance; this stops at the last page if the booking is not found (for
  // example it was since removed), so it cannot loop.
  useEffect(() => {
    if (!focusId || !data) return;
    const here = data.content.some((b) => b.id === focusId);
    if (!here && page < (data.totalPages ?? 1) - 1) setPage((current) => current + 1);
  }, [data, focusId, page]);

  // Bring the focused booking into view once it is on the loaded page.
  const focusRef = useRef(null);
  useEffect(() => {
    if (focusRef.current) focusRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [data]);

  function chooseStatus(next) {
    const p = new URLSearchParams(params);
    if (next) p.set('status', next);
    else p.delete('status');
    // The focus highlight belongs to the arriving link, not to a filter the owner then picks.
    p.delete('focus');
    setParams(p, { replace: true });
    setPage(0);
  }

  async function run(fn, id) {
    setBusyId(id);
    setActionError('');
    try {
      await fn();
      setRefreshKey((key) => key + 1);
    } catch (caught) {
      setActionError(getErrorMessage(caught));
    } finally {
      setBusyId(null);
    }
  }

  const now = Date.now();
  // Mirrors the booking-service rules: a confirmed booking can be marked done once it has ended, and cancelled only
  // before it starts. The server enforces both; this just hides buttons that would always fail.
  const canComplete = (b) => b.status === 'CONFIRMED' && new Date(b.endTime).getTime() <= now;
  const canCancel = (b) =>
    ['CONFIRMED', 'HOLD', 'PENDING_PAYMENT'].includes(b.status) && new Date(b.startTime).getTime() > now;

  function complete(b) {
    run(() => bookingApi.complete(b.id), b.id);
  }
  function cancel(b) {
    if (!window.confirm(`Cancel the ${formatDateTime(b.startTime, b.timezone)} booking at ${b.studioName}?`)) return;
    run(() => bookingApi.cancel(b.id, 'Cancelled by the owner'), b.id);
  }

  return (
    <>
      <PageHeader title="Bookings" subtitle="Bookings taken on your studios." />

      <div className="chip-row mb-4">
        {FILTERS.map((filter) => (
          <button
            key={filter.value || 'all'}
            type="button"
            className={status === filter.value ? 'chip is-active' : 'chip'}
            onClick={() => chooseStatus(filter.value)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {actionError && <Alert type="error" message={actionError} />}

      <DataState loading={loading} error={error}>
        {data?.content.length === 0 ? (
          <EmptyState
            title={status ? 'No bookings with that status' : 'No bookings yet'}
            message={
              status
                ? 'Try another status, or clear the filter.'
                : 'When someone books one of your studios, it shows up here and you are alerted in the bell.'
            }
          >
            <Link to="/owner/studios">Manage your studios</Link>
          </EmptyState>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Booking</th>
                    <th>When</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data?.content.map((booking) => {
                    const focused = booking.id === focusId;
                    return (
                      <tr
                        key={booking.id}
                        ref={focused ? focusRef : null}
                        className={focused ? 'row-focus' : undefined}
                      >
                        <td>
                          <span className="booking-studio">{booking.studioName}</span>
                          <span className="booking-ref">#{booking.id}</span>
                        </td>
                        <td>
                          {formatDateTime(booking.startTime, booking.timezone)}
                          <span className="booking-till">to {formatClockTime(booking.endTime, booking.timezone)}</span>
                        </td>
                        <td>{formatPrice(booking.totalAmount)}</td>
                        <td>
                          <StatusBadge value={booking.status} />
                        </td>
                        <td>
                          <div className="booking-actions">
                            {canComplete(booking) && (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={busyId === booking.id}
                                onClick={() => complete(booking)}
                              >
                                Mark complete
                              </Button>
                            )}
                            {canCancel(booking) && (
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={busyId === booking.id}
                                onClick={() => cancel(booking)}
                              >
                                Cancel
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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
