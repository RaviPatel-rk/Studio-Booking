import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { SESSION_EXPIRED_EVENT } from '@/shared/api/apiClient';
import { tokenStorage } from '@/shared/api/tokenStorage';
import { authApi } from '../api/authApi';
import { userApi } from '../api/userApi';

const AuthContext = createContext(null);

/**
 * Holds the signed-in user for the whole app.
 *  - user: the profile from auth-service, or null when logged out
 *  - initializing: true while a saved login is being checked after a page refresh
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(Boolean(tokenStorage.getAccessToken()));

  // After a page refresh, use the saved token to load the profile again.
  useEffect(() => {
    if (!tokenStorage.getAccessToken()) return;

    userApi
      .getMe()
      .then(setUser)
      .catch(() => tokenStorage.clear())
      .finally(() => setInitializing(false));
  }, []);

  // The API client announces it when the refresh token stops working.
  useEffect(() => {
    const handleExpired = () => setUser(null);
    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
  }, []);

  /** Saves the tokens from login or register and remembers the user. Returns the user. */
  const startSession = useCallback((authResponse) => {
    tokenStorage.save(authResponse);
    setUser(authResponse.user);
    return authResponse.user;
  }, []);

  const login = useCallback(async (credentials) => startSession(await authApi.login(credentials)), [startSession]);

  const register = useCallback(async (details) => startSession(await authApi.register(details)), [startSession]);

  const logout = useCallback(async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    try {
      if (refreshToken) await authApi.logout(refreshToken);
    } catch {
      // Logging out locally must work even if the server cannot be reached.
    }
    tokenStorage.clear();
    setUser(null);
  }, []);

  const hasRole = useCallback((role) => Boolean(user?.roles?.includes(role)), [user]);

  const value = useMemo(
    () => ({ user, initializing, isLoggedIn: Boolean(user), login, register, logout, setUser, hasRole }),
    [user, initializing, login, register, logout, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
