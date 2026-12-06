import { apiClient, unwrap } from '@/shared/api/apiClient';

/** Calls for studio owners: /api/v1/owner/studios/**. The gateway requires the OWNER role. */
export const ownerStudioApi = {
  list: ({ page = 0, size = 20 } = {}) => unwrap(apiClient.get('/owner/studios', { params: { page, size } })),
  get: (id) => unwrap(apiClient.get(`/owner/studios/${id}`)),
  create: (body) => unwrap(apiClient.post('/owner/studios', body)),

  /** Replaces every field, so always send the whole form. */
  update: (id, body) => unwrap(apiClient.put(`/owner/studios/${id}`, body)),

  /** Only drafts can be deleted. Other studios are deactivated instead. */
  remove: (id) => unwrap(apiClient.delete(`/owner/studios/${id}`)),

  /** status: 'ACTIVE' publishes the studio (and sends it to admin approval), 'INACTIVE' takes it down. */
  updateStatus: (id, status) => unwrap(apiClient.patch(`/owner/studios/${id}/status`, { status })),

  /** body: { imageUrl, displayOrder, primary }. Adds an image via hosted URL. */
  addImage: (id, body) => unwrap(apiClient.post(`/owner/studios/${id}/images`, body)),

  /** Uploads multiple image files saved as BLOBs in the database. */
  uploadImages: (id, files, primary = false) => {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }
    formData.append('primary', primary);
    return unwrap(
      apiClient.post(`/owner/studios/${id}/images/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      }),
    );
  },

  /** Sets a specific image as the main/primary photo. */
  setPrimaryImage: (id, imageId) => unwrap(apiClient.patch(`/owner/studios/${id}/images/${imageId}/primary`)),

  /** Removes an image from a studio. */
  removeImage: (id, imageId) => unwrap(apiClient.delete(`/owner/studios/${id}/images/${imageId}`)),

  /** Downloads the blank bulk-upload spreadsheet as a Blob. */
  bulkTemplate: () =>
    apiClient.get('/owner/studios/import/template', { responseType: 'blob' }).then((response) => response.data),

  /** Uploads a filled .xlsx. Returns the per-row report { totalRows, created, failed, rows }. */
  bulkImport: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return unwrap(
      apiClient.post('/owner/studios/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      }),
    );
  },
};
