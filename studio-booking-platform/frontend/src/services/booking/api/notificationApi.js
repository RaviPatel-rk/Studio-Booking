import { apiClient, unwrap } from '@/shared/api/apiClient';

/** In-app notifications of the logged-in user (booking-service). */
export const notificationApi = {
  /** Returns { content, page, size, totalElements, totalPages }, newest first. */
  list: (params) => unwrap(apiClient.get('/users/me/notifications', { params })),
  /** { unread: number }, for the bell in the navigation bar. */
  unreadCount: () => unwrap(apiClient.get('/users/me/notifications/unread-count')),
  markRead: (id) => unwrap(apiClient.post(`/users/me/notifications/${id}/read`)),
  markAllRead: () => unwrap(apiClient.post('/users/me/notifications/read-all')),
};
