import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClickOutside } from '@/shared/hooks/useClickOutside';
import { timeAgo } from '@/shared/utils/format';
import { useOwnerNotifications } from '../hooks/useOwnerNotifications';

/**
 * The owner's notification bell in the navbar. Shown only for a signed-in owner (the caller gates it with `enabled`).
 * The unread count polls in the background; the list is fetched only when the dropdown is opened, so a closed bell
 * costs one tiny request every 45 seconds and nothing more.
 */
export default function NotificationBell({ enabled }) {
  const { unread, items, loading, loadList, markRead, markAllRead } = useOwnerNotifications(enabled);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const close = useCallback(() => setOpen(false), []);
  const ref = useClickOutside(open, close);

  if (!enabled) return null;

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) loadList();
  }

  function openItem(item) {
    if (!item.read) markRead(item.id);
    close();
    // There is no owner-side booking detail page; the bookings list is where the owner acts on it.
    navigate(item.bookingId ? `/owner/bookings?focus=${item.bookingId}` : '/owner/bookings');
  }

  const badge = unread > 9 ? '9+' : String(unread);

  return (
    <div className="bell" ref={ref}>
      <button
        type="button"
        className="bell-btn"
        onClick={toggle}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unread > 0 && <span className="bell-badge" aria-hidden="true">{badge}</span>}
      </button>

      {open && (
        <div className="bell-pop" role="menu">
          <div className="bell-head">
            <span className="bell-title">Notifications</span>
            {unread > 0 && (
              <button type="button" className="bell-mark" onClick={markAllRead}>
                Mark all read
              </button>
            )}
          </div>

          <div className="bell-list">
            {loading ? (
              <p className="bell-empty">Loading…</p>
            ) : items.length === 0 ? (
              <p className="bell-empty">No notifications yet. You will be alerted here when one of your spaces is booked.</p>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={item.read ? 'bell-item' : 'bell-item is-unread'}
                  onClick={() => openItem(item)}
                >
                  {!item.read && <span className="bell-dot" aria-hidden="true" />}
                  <span className="bell-item-body">
                    <span className="bell-item-title">{item.title}</span>
                    <span className="bell-item-text">{item.body}</span>
                    <span className="bell-item-time">{timeAgo(item.createdAt)}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
