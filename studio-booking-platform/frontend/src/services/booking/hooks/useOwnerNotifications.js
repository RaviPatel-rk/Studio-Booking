import { useCallback, useEffect, useRef, useState } from 'react';
import { notificationApi } from '../api/bookingApi';

const POLL_MS = 45000;

/**
 * Drives the owner's notification bell.
 *
 * There is no realtime channel in this stack, so the unread count is polled. The interval is long (45s) because a
 * booking alert is not time-critical to the second, and a tighter poll would hammer the gateway for every owner with
 * the page open. Polling pauses while the tab is hidden and runs once on the way back, so a backgrounded tab costs
 * nothing and still refreshes the moment it is looked at.
 *
 * Every call is guarded: before booking-service is restarted with the notifications endpoint, these 404, and the bell
 * must simply show nothing rather than throw. `enabled` is false for anyone who is not a signed-in owner, so the
 * poll never runs for them.
 */
export function useOwnerNotifications(enabled) {
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const timer = useRef(null);

  const refreshCount = useCallback(async () => {
    if (!enabled) return;
    try {
      const data = await notificationApi.unreadCount();
      setUnread(Number(data?.count) || 0);
    } catch {
      // Endpoint missing (pre-restart) or a transient error: leave the last known count, do not surface it.
    }
  }, [enabled]);

  const loadList = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const data = await notificationApi.list({ page: 0, size: 12 });
      setItems(data?.content ?? []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  const markRead = useCallback(async (id) => {
    // Optimistic: drop the badge straight away, then tell the server.
    setItems((current) => current.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setUnread((n) => Math.max(0, n - 1));
    try {
      await notificationApi.markRead(id);
    } catch {
      refreshCount();
    }
  }, [refreshCount]);

  const markAllRead = useCallback(async () => {
    setItems((current) => current.map((n) => ({ ...n, read: true })));
    setUnread(0);
    try {
      await notificationApi.markAllRead();
    } catch {
      refreshCount();
    }
  }, [refreshCount]);

  useEffect(() => {
    if (!enabled) {
      setUnread(0);
      setItems([]);
      return undefined;
    }

    refreshCount();
    const start = () => {
      stop();
      timer.current = setInterval(refreshCount, POLL_MS);
    };
    const stop = () => {
      if (timer.current) clearInterval(timer.current);
      timer.current = null;
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshCount();
        start();
      } else {
        stop();
      }
    };

    start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled, refreshCount]);

  return { unread, items, loading, loadList, markRead, markAllRead };
}
