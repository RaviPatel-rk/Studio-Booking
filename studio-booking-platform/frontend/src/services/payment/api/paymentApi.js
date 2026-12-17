import { apiClient, unwrap } from '@/shared/api/apiClient';

/**
 * Calls to payment-service (port 8084, registered as `payment-service` in Eureka).
 *
 * Current behaviour (no Razorpay credentials):
 *   pay(bookingId) → POST /payments/pay → confirms the booking immediately, returns PaymentResponse.
 *
 * Future Razorpay steps (once credentials are added):
 *   1. Call pay(bookingId) → returns { razorpayOrderId, amountPaise, currency }.
 *   2. Open Razorpay JS checkout with the order id.
 *   3. Razorpay calls the webhook → booking confirmed server-side.
 *   4. Redirect to booking detail and show the confirmed status.
 */
export const paymentApi = {
  // ---- Customer ----

  /**
   * Pay for a booking.
   * No Razorpay: confirms immediately and returns PaymentResponse.
   * With Razorpay: returns OrderResponse with razorpayOrderId for browser checkout.
   */
  pay: (bookingId) => unwrap(apiClient.post('/payments/pay', { bookingId })),

  /** Get one payment by id (customer sees only their own). */
  get: (id) => unwrap(apiClient.get(`/payments/${id}`)),

  // ---- Owner ----

  /** Earnings summary + recent captures list. params: { page, size }. Returns EarningsResponse. */
  getEarnings: (params) => unwrap(apiClient.get('/owner/earnings', { params })),

  /** Full payout history. params: { page, size }. Returns PageResponse<PaymentResponse>. */
  getPayouts: (params) => unwrap(apiClient.get('/owner/payouts', { params })),

  // ---- Admin ----

  /** List all payments. params: { status?, page, size }. Returns PageResponse<PaymentResponse>. */
  listForAdmin: (params) => unwrap(apiClient.get('/admin/payments', { params })),

  /** Get one payment by id (admin sees any). */
  getForAdmin: (id) => unwrap(apiClient.get(`/admin/payments/${id}`)),

  /** Issue a refund for a captured payment. body: { amount?, reason }. Returns PaymentResponse. */
  refund: (id, body) => unwrap(apiClient.post(`/payments/${id}/refund`, body)),

  /** Admin platform revenue report. params: { from?, to?, page, size }. Returns AdminReportResponse. */
  adminReport: (params) => unwrap(apiClient.get('/admin/reports/payments', { params })),
};
