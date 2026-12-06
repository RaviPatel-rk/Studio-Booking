import { apiClient, unwrap } from '@/shared/api/apiClient';
import { removeEmptyValues, repeatedArrayParams } from '@/shared/utils/params';

/** How many rows to pull per district when several are selected. See `search` below. */
const MERGE_FETCH_SIZE = 60;

function getPage(params) {
  return unwrap(
    apiClient.get('/studios', {
      params: removeEmptyValues(params),
      paramsSerializer: repeatedArrayParams,
    }),
  );
}

/** Public, read-only calls to studio-service. Guests can use all of them. */
export const publicStudioApi = {
  /**
   * filters: { q, cities: [names], category, minCapacity, minPrice, maxPrice,
   *            amenities: [ids], sort: 'newest' | 'name', page, size }
   * Prices are rupees per hour. Returns { content, page, size, totalElements, totalPages }.
   *
   * The backend search takes a single `city`. Selecting several districts is a
   * product requirement, so for more than one we ask for each district and merge
   * here. That is fine at launch volume but it paginates client side and caps at
   * MERGE_FETCH_SIZE per district. Replace this with a repeated `city` parameter
   * on studio-service when the catalogue outgrows it.
   */
  search: async (filters = {}) => {
    const { cities = [], page = 0, size = 12, ...rest } = filters;
    const selected = cities.filter(Boolean);

    if (selected.length <= 1) {
      return getPage({ ...rest, city: selected[0], page, size });
    }

    const pages = await Promise.all(
      selected.map((city) => getPage({ ...rest, city, page: 0, size: MERGE_FETCH_SIZE })),
    );

    const seen = new Set();
    const merged = [];
    pages.forEach((result) => {
      result.content.forEach((studio) => {
        if (!seen.has(studio.id)) {
          seen.add(studio.id);
          merged.push(studio);
        }
      });
    });

    if (rest.sort === 'name') {
      merged.sort((a, b) => a.name.localeCompare(b.name));
    }

    const start = page * size;
    return {
      content: merged.slice(start, start + size),
      page,
      size,
      totalElements: merged.length,
      totalPages: Math.max(1, Math.ceil(merged.length / size)),
    };
  },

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
