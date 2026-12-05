/** Keeps the login tokens in the browser so a page refresh does not log the user out. */
const ACCESS_KEY = 'sb.accessToken';
const REFRESH_KEY = 'sb.refreshToken';

export const tokenStorage = {
  getAccessToken: () => localStorage.getItem(ACCESS_KEY),
  getRefreshToken: () => localStorage.getItem(REFRESH_KEY),

  /** Accepts the auth-service response: { accessToken, refreshToken, ... }. */
  save({ accessToken, refreshToken }) {
    localStorage.setItem(ACCESS_KEY, accessToken);
    localStorage.setItem(REFRESH_KEY, refreshToken);
  },

  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};
