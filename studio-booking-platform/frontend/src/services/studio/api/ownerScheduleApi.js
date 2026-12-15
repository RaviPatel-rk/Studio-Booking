import { apiClient, unwrap } from '@/shared/api/apiClient';

/**
 * Owner calls for opening hours, blocked periods, prices and booking settings of one studio.
 * The gateway requires the OWNER role for /api/v1/owner/**.
 */
export const ownerScheduleApi = {
  // { slotIntervalMinutes, minDurationMinutes, bufferMinutes }
  getSettings: (studioId) => unwrap(apiClient.get(`/owner/studios/${studioId}/booking-settings`)),
  updateSettings: (studioId, settings) => unwrap(apiClient.put(`/owner/studios/${studioId}/booking-settings`, settings)),

  // [{ dayOfWeek: 1..7, startTime: "09:00", endTime: "18:00" }]. Saving replaces the whole week.
  getRules: (studioId) => unwrap(apiClient.get(`/owner/studios/${studioId}/availability-rules`)),
  saveRules: (studioId, rules) => unwrap(apiClient.put(`/owner/studios/${studioId}/availability-rules`, { rules })),

  // [{ id, startTime, endTime, reason }] - only periods that have not ended yet.
  listBlocked: (studioId) => unwrap(apiClient.get(`/owner/studios/${studioId}/blocked-slots`)),
  addBlocked: (studioId, body) => unwrap(apiClient.post(`/owner/studios/${studioId}/blocked-slots`, body)),
  removeBlocked: (blockedSlotId) => unwrap(apiClient.delete(`/owner/blocked-slots/${blockedSlotId}`)),

  // { defaultHourlyPrice, bands: [{ dayOfWeek | null, startTime, endTime, hourlyPrice }] }. Saving replaces everything.
  getPricing: (studioId) => unwrap(apiClient.get(`/owner/studios/${studioId}/pricing`)),
  savePricing: (studioId, pricing) => unwrap(apiClient.put(`/owner/studios/${studioId}/pricing`, pricing)),

  // [{ name, description }]. Saving replaces the whole list.
  getEquipment: (studioId) => unwrap(apiClient.get(`/owner/studios/${studioId}/equipment`)),
  saveEquipment: (studioId, items) => unwrap(apiClient.put(`/owner/studios/${studioId}/equipment`, { items })),
};
