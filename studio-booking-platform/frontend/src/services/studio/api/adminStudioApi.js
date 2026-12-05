import { apiClient, unwrap } from '@/shared/api/apiClient';
import { removeEmptyValues } from '@/shared/utils/params';

/** Calls for admins: studio moderation and the category / amenity lists. The gateway requires ADMIN. */
export const adminStudioApi = {
  list: ({ approvalStatus, page = 0, size = 20 } = {}) =>
    unwrap(apiClient.get('/admin/studios', { params: removeEmptyValues({ approvalStatus, page, size }) })),

  /** Studios that were published and are waiting for a decision. */
  listPending: ({ page = 0, size = 20 } = {}) =>
    unwrap(apiClient.get('/admin/studios/pending', { params: { page, size } })),

  get: (id) => unwrap(apiClient.get(`/admin/studios/${id}`)),
  approve: (id) => unwrap(apiClient.patch(`/admin/studios/${id}/approve`)),
  reject: (id) => unwrap(apiClient.patch(`/admin/studios/${id}/reject`)),
};

export const adminCatalogApi = {
  // Categories are never deleted, only set to INACTIVE.
  listCategories: () => unwrap(apiClient.get('/admin/categories')),
  createCategory: (body) => unwrap(apiClient.post('/admin/categories', body)),
  updateCategory: (id, body) => unwrap(apiClient.put(`/admin/categories/${id}`, body)),
  updateCategoryStatus: (id, status) => unwrap(apiClient.patch(`/admin/categories/${id}/status`, { status })),

  // Amenities can be deleted, but the server answers 409 while a studio still uses one.
  createAmenity: (name) => unwrap(apiClient.post('/admin/amenities', { name })),
  updateAmenity: (id, name) => unwrap(apiClient.put(`/admin/amenities/${id}`, { name })),
  deleteAmenity: (id) => unwrap(apiClient.delete(`/admin/amenities/${id}`)),
};
