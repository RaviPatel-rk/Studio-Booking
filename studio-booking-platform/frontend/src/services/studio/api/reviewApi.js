import { apiClient, unwrap } from '@/shared/api/apiClient';

/** Reviews, favorites and admin moderation. Listing reviews is public; everything else needs a login. */
export const reviewApi = {
  /** Visible reviews of a studio. Returns { content, page, size, totalElements, totalPages }. */
  list: (idOrSlug, params) => unwrap(apiClient.get(`/studios/${idOrSlug}/reviews`, { params })),
  /** body: { bookingId, rating: 1..5, comment }. The booking must be COMPLETED and belong to the caller. */
  create: (idOrSlug, body) => unwrap(apiClient.post(`/studios/${idOrSlug}/reviews`, body)),

  // Admin: params { status: 'VISIBLE' | 'HIDDEN', page, size }
  listForAdmin: (params) => unwrap(apiClient.get('/admin/reviews', { params })),
  setStatus: (reviewId, status) => unwrap(apiClient.patch(`/admin/reviews/${reviewId}/status`, { status })),
};

export const favoriteApi = {
  list: (params) => unwrap(apiClient.get('/users/me/favorites', { params })),
  /** Only the studio ids, to mark the hearts on a page. */
  ids: () => unwrap(apiClient.get('/users/me/favorites/ids')),
  add: (studioId) => unwrap(apiClient.put(`/users/me/favorites/${studioId}`)),
  remove: (studioId) => unwrap(apiClient.delete(`/users/me/favorites/${studioId}`)),
};
