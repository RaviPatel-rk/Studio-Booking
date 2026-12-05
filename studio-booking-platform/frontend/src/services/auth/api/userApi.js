import { apiClient, unwrap } from '@/shared/api/apiClient';
import { removeEmptyValues } from '@/shared/utils/params';

/** Calls to auth-service for the signed-in user and for admins managing users. */
export const userApi = {
  getMe: () => unwrap(apiClient.get('/users/me')),
  updateMe: (body) => unwrap(apiClient.put('/users/me', body)),

  // ADMIN only
  listUsers: ({ status, page = 0, size = 20 } = {}) =>
    unwrap(apiClient.get('/admin/users', { params: removeEmptyValues({ status, page, size }) })),
  getUser: (id) => unwrap(apiClient.get(`/admin/users/${id}`)),
  updateUserStatus: (id, status) => unwrap(apiClient.patch(`/admin/users/${id}/status`, { status })),
  updateUserRoles: (id, roles) => unwrap(apiClient.put(`/admin/users/${id}/roles`, { roles })),
};
