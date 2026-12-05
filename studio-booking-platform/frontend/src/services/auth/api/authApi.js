import { apiClient, unwrap } from '@/shared/api/apiClient';

/** Calls to auth-service: /api/v1/auth/**. All of these are public at the gateway. */
export const authApi = {
  register: (body) => unwrap(apiClient.post('/auth/register', body)),
  login: (body) => unwrap(apiClient.post('/auth/login', body)),
  logout: (refreshToken) => unwrap(apiClient.post('/auth/logout', { refreshToken })),

  /** Sends a one-time code to an email or phone. The server always answers 202. */
  sendOtp: (target) => unwrap(apiClient.post('/auth/otp/send', { target })),
  verifyOtp: (target, code) => unwrap(apiClient.post('/auth/otp/verify', { target, code })),

  forgotPassword: (target) => unwrap(apiClient.post('/auth/password/forgot', { target })),
  resetPassword: (target, code, newPassword) =>
    unwrap(apiClient.post('/auth/password/reset', { target, code, newPassword })),
};
