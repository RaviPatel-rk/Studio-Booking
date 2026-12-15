import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '@/shared/api/apiError';
import Alert from '@/shared/components/Alert';
import Button from '@/shared/components/Button';
import DataState from '@/shared/components/DataState';
import EmptyState from '@/shared/components/EmptyState';
import PageHeader from '@/shared/components/PageHeader';
import Pagination from '@/shared/components/Pagination';
import { useAuth } from '@/services/auth/context/AuthContext';
import { useFetch } from '@/shared/hooks/useFetch';
import { formatDateTime } from '@/shared/utils/format';
import { notificationApi } from '../api/notificationApi';

/** Route: /account/notifications - booking messages for the logged-in user. Opening one marks it as read. */
export default function NotificationsPage() {
  const { hasRole } = useAuth();
  const [page, setPage] = useState(0);
  const [actionError, setActionError] = useState('');
  const { data, loading, error, reload } = useFetch(() => notificationApi.list({ page, size: 20 }), [page]);

  async function run(action) {
    setActionError('');
    try {
      await action();
      reload();
    } catch (caught) {
      setActionError(getErrorMessage(caught));
    }
  }

  /** Owners open the booking on their bookings page, customers on the booking detail page. */
  function bookingLink(notification) {
    if (!notification.bookingId) return null;
    return notification.type === 'NEW_BOOKING' || (hasRole('OWNER') && notification.type === 'BOOKING_REMINDER')
      ? '/owner/bookings'
      : `/account/bookings/${notification.bookingId}`;
  }

  return (
    <>
      <PageHeader title="Notifications" subtitle="Updates about your bookings.">
        <Button variant="outline" onClick={() => run(() => notificationApi.markAllRead())}>
          Mark all as read
        </Button>
      </PageHeader>
      <Alert type="error" message={actionError} />

      <DataState loading={loading} error={error}>
        {data?.content.length === 0 ? (
          <EmptyState title="No notifications" message="Booking updates will show up here." />
        ) : (
          <ul className="notification-list">
            {data?.content.map((notification) => (
              <li key={notification.id} className={notification.read ? 'notification' : 'notification unread'}>
                <div className="row row-between">
                  <strong>{notification.title}</strong>
                  <span className="text-muted">{formatDateTime(notification.createdAt)}</span>
                </div>
                <p>{notification.message}</p>
                <div className="row">
                  {bookingLink(notification) && (
                    <Link
                      to={bookingLink(notification)}
                      onClick={() => !notification.read && notificationApi.markRead(notification.id).catch(() => {})}
                    >
                      View booking
                    </Link>
                  )}
                  {!notification.read && (
                    <Button size="sm" variant="ghost" onClick={() => run(() => notificationApi.markRead(notification.id))}>
                      Mark as read
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} totalPages={data?.totalPages} onChange={setPage} />
      </DataState>
    </>
  );
}
