import { apiClient, unwrap } from '@/shared/api/apiClient';
import { removeEmptyValues, repeatedArrayParams } from '@/shared/utils/params';

/** Public, read-only calls to studio-service. Guests can use all of them. */
export const publicStudioApi = {
  /**
   * filters: { q, city, category, minCapacity, minPrice, maxPrice, amenities: [ids], sort: 'newest' | 'name', page, size }
   * Prices are rupees per hour. Returns { content, page, size, totalElements, totalPages }.
   */
  search: (filters = {}) =>
    unwrap(
      apiClient.get('/studios', {
        params: removeEmptyValues(filters),
        paramsSerializer: repeatedArrayParams,
      }),
    ),

  /** `idOrSlug` can be the numeric id or the slug. */
  getStudio: (idOrSlug) => unwrap(apiClient.get(`/studios/${idOrSlug}`)),

  /**
   * Free slots of one day. `date` is "YYYY-MM-DD" in the studio's timezone.
   * Returns { date, timezone, currency, durationMinutes, slotIntervalMinutes, slots: [{ startTime, endTime, price }] }.
   */
  getAvailability: (idOrSlug, { date, durationMinutes }) =>
    unwrap(apiClient.get(`/studios/${idOrSlug}/availability`, { params: removeEmptyValues({ date, durationMinutes }) })),

  listCategories: () => unwrap(apiClient.get('/categories')),
  listAmenities: () => unwrap(apiClient.get('/amenities')),
};
