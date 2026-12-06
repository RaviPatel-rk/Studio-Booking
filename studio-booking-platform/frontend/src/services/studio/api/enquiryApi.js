import { apiClient, unwrap } from '@/shared/api/apiClient';

/** Live-location and add-on enquiries. Submitting is open to guests; the admin views need the ADMIN role. */
export const enquiryApi = {
  /**
   * Send an enquiry. `body` is { type, contactName, contactPhone, contactEmail?, city?, locationType?,
   * startDate?, endDate?, budget?, studioId?, message?, addOnIds? }. The server attaches the user id itself
   * when the sender is logged in, so we never pass it.
   */
  submit: (body) => unwrap(apiClient.post('/enquiries', body)),
};

/** Admin enquiry inbox: /api/v1/admin/enquiries/**. */
export const adminEnquiryApi = {
  list: ({ status, type, page = 0, size = 20 } = {}) =>
    unwrap(apiClient.get('/admin/enquiries', { params: { status, type, page, size } })),
  summary: () => unwrap(apiClient.get('/admin/enquiries/summary')),
  updateStatus: (id, status) => unwrap(apiClient.patch(`/admin/enquiries/${id}/status`, { status })),
};
