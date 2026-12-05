import axios from 'axios';
import { tokenStorage } from './tokenStorage';

/** Fired when the refresh token no longer works, so the app can show the login page. */
export const SESSION_EXPIRED_EVENT = 'auth:session-expired';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

/** Every service is reached through the api-gateway, so one client is enough. */
export const apiClient = axios.create({ baseURL });

/** A client without interceptors, used only to refresh the token. */
const plainClient = axios.create({ baseURL });

/** Turns an axios request into just its response body. */
export const unwrap = (request) => request.then((response) => response.data);

/** The auth endpoints are public, so a stale token must not be sent to them. */
const isAuthUrl = (url = '') => url.startsWith('/auth/');

apiClient.interceptors.request.use((config) => {
  const accessToken = tokenStorage.getAccessToken();
  if (accessToken && !isAuthUrl(config.url)) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// Several requests can fail at once when the access token expires.
// They all wait for the same refresh call instead of starting one each.
let refreshPromise = null;

function refreshTokens() {
  if (!refreshPromise) {
    refreshPromise = plainClient
      .post('/auth/refresh', { refreshToken: tokenStorage.getRefreshToken() })
      .then((response) => {
        tokenStorage.save(response.data);
        return response.data.accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const expired = error.response?.status === 401;
    const canRetry =
      expired && original && !original.retried && !isAuthUrl(original.url) && tokenStorage.getRefreshToken();

    if (!canRetry) {
      return Promise.reject(error);
    }

    original.retried = true;
    try {
      const accessToken = await refreshTokens();
      original.headers.Authorization = `Bearer ${accessToken}`;
      return apiClient(original);
    } catch (refreshError) {
      tokenStorage.clear();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
      return Promise.reject(error);
    }
  },
);
