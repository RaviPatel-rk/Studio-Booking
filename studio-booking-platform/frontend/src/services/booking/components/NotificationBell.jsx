import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { notificationApi } from '../api/notificationApi';

const REFRESH_MS = 30000;

/** The bell in the navigation bar: a link to the notifications page with the unread count. Checks every 30 s. */
export default function NotificationBell() {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let cancelled = false;

    function load() {
      notificationApi
        .unreadCount()
        .then((result) => {
          if (!cancelled) setUnread(result.unread);
        })
        // The bell is decoration: if booking-service is down it simply shows no count.
        .catch(() => {});
    }

    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return (
    <Link to="/account/notifications" className="notification-bell" title="Notifications">
      <span aria-hidden="true">🔔</span>
      <span className="sr-only">Notifications</span>
      {unread > 0 && <span className="notification-count">{unread > 99 ? '99+' : unread}</span>}
    </Link>
  );
}
