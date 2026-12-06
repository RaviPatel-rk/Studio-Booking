import { apiClient, unwrap } from '@/shared/api/apiClient';

/**
 * Calls to booking-service (port 8083, through the gateway). Written, but never run against the frontend.
 * The paths follow section 8.4 of the PDF.
 * Not built yet on the backend: getInvoice (GET /bookings/{id}/invoice answers 404 for now).
 */
export const bookingApi = {
  /** body: { studioId, startTime, endTime } with ISO times such as 2026-12-05T10:00:00+05:30. Creates a HOLD. */
  createHold: (body) => unwrap(apiClient.post('/bookings/hold', body)),
  get: (id) => unwrap(apiClient.get(`/bookings/${id}`)),
  cancel: (id, reason) => unwrap(apiClient.post(`/bookings/${id}/cancel`, { reason })),
  /** TESTING ONLY: confirms the booking without a payment. Remove when payment-service exists. */
  testPay: (id) => unwrap(apiClient.post(`/bookings/${id}/test-pay`)),
  getInvoice: (id) => unwrap(apiClient.get(`/bookings/${id}/invoice`)),

  listMine: (params) => unwrap(apiClient.get('/users/me/bookings', { params })),
  listForOwner: (params) => unwrap(apiClient.get('/owner/bookings', { params })),
  complete: (id) => unwrap(apiClient.post(`/owner/bookings/${id}/complete`)),
  ownerDashboard: () => unwrap(apiClient.get('/owner/dashboard')),
  /** params: { from, to } ISO with offset, at most 62 days apart. */
  ownerCalendar: (params) => unwrap(apiClient.get('/owner/calendar', { params })),
  listForAdmin: (params) => unwrap(apiClient.get('/admin/bookings', { params })),
};

/**
 * The owner's booking alerts (booking-service). The bell polls `unreadCount`, and opens the dropdown with `list`.
 * Scoped to the caller on the server, so there is no user id to pass.
 */
export const notificationApi = {
  list: (params) => unwrap(apiClient.get('/owner/notifications', { params })),
  unreadCount: () => unwrap(apiClient.get('/owner/notifications/unread-count')),
  markRead: (id) => unwrap(apiClient.post(`/owner/notifications/${id}/read`)),
  markAllRead: () => unwrap(apiClient.post('/owner/notifications/read-all')),
};
