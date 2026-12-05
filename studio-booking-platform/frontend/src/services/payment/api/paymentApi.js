import { apiClient, unwrap } from '@/shared/api/apiClient';

/**
 * Calls to payment-service. NOT BUILT YET on the backend (PDF sprint 7).
 * The paths follow section 8.5 of the PDF.
 * Important: the result of the Razorpay checkout in the browser is NOT proof of payment.
 * The booking only becomes CONFIRMED after the server verifies the Razorpay webhook,
 * so after checkout the page should reload the booking and show whatever status the server reports.
 */
export const paymentApi = {
  createOrder: (bookingId) => unwrap(apiClient.post('/payments/create-order', { bookingId })),
  verify: (body) => unwrap(apiClient.post('/payments/verify', body)),
  get: (id) => unwrap(apiClient.get(`/payments/${id}`)),

  // ADMIN only
  refund: (id, body) => unwrap(apiClient.post(`/payments/${id}/refund`, body)),
  listForAdmin: (params) => unwrap(apiClient.get('/admin/payments', { params })),
};
