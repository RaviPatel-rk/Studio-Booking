import { apiClient, unwrap } from '@/shared/api/apiClient';

/**
 * Calls to booking-service (port 8083, through the gateway). Written, but never run against the frontend.
 * The paths follow section 8.4 of the PDF.
 */
export const bookingApi = {
  /** body: { studioId, startTime, endTime } with ISO times such as 2026-12-05T10:00:00+05:30. Creates a HOLD. */
  createHold: (body) => unwrap(apiClient.post('/bookings/hold', body)),
  /** body: { studioId, slots: [{ startTime, endTime }] }, at most 10. All slots are held or none. Returns a list of bookings. */
  createHolds: (body) => unwrap(apiClient.post('/bookings/hold/batch', body)),
  get: (id) => unwrap(apiClient.get(`/bookings/${id}`)),
  cancel: (id, reason) => unwrap(apiClient.post(`/bookings/${id}/cancel`, { reason })),
  /** TESTING ONLY: confirms the booking without a payment. Remove when payment-service exists. */
  testPay: (id) => unwrap(apiClient.post(`/bookings/${id}/test-pay`)),
  /** Only for a confirmed or completed booking (409 otherwise). */
  getInvoice: (id) => unwrap(apiClient.get(`/bookings/${id}/invoice`)),
  /** { hoursUntilStart, refundPercent, refundAmount, currency, policy }. Informational: nothing is refunded yet. */
  cancellationPreview: (id) => unwrap(apiClient.get(`/bookings/${id}/cancellation-preview`)),

  listMine: (params) => unwrap(apiClient.get('/users/me/bookings', { params })),
  listForOwner: (params) => unwrap(apiClient.get('/owner/bookings', { params })),
  complete: (id) => unwrap(apiClient.post(`/owner/bookings/${id}/complete`)),
  ownerDashboard: () => unwrap(apiClient.get('/owner/dashboard')),
  /** params: { from, to } ISO with offset, at most 62 days apart. */
  ownerCalendar: (params) => unwrap(apiClient.get('/owner/calendar', { params })),
  listForAdmin: (params) => unwrap(apiClient.get('/admin/bookings', { params })),
};
