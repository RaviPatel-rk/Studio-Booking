import { apiClient, unwrap } from '@/shared/api/apiClient';

/** Add-on catalogue. The public list is open to guests; the admin calls need the ADMIN role at the gateway. */
export const addOnApi = {
  /** Active add-ons for the public catalogue. Pass a category value to narrow it. */
  list: (category) =>
    unwrap(apiClient.get('/add-ons', { params: category ? { category } : {} })),
};

/** Admin add-on management: /api/v1/admin/add-ons/**. */
export const adminAddOnApi = {
  /** Everything, including inactive. */
  list: () => unwrap(apiClient.get('/admin/add-ons')),
  create: (body) => unwrap(apiClient.post('/admin/add-ons', body)),
  update: (id, body) => unwrap(apiClient.put(`/admin/add-ons/${id}`, body)),
  remove: (id) => unwrap(apiClient.delete(`/admin/add-ons/${id}`)),
};
