import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../../services';
import { tokenStore } from '../../services/apiClient';

const AuthContext = createContext(null);
const USER_KEY = 'capullet_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return tokenStore.get() ? JSON.parse(localStorage.getItem(USER_KEY)) : null;
    } catch {
      return null;
    }
  });
  const [checking, setChecking] = useState(Boolean(tokenStore.get()));

  const clearSession = useCallback(() => {
    tokenStore.clear();
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  // Validasi token yang tersimpan saat aplikasi dibuka
  useEffect(() => {
    if (!tokenStore.get()) return;
    authApi
      .me()
      .then((me) => {
        setUser(me);
        localStorage.setItem(USER_KEY, JSON.stringify(me));
      })
      .catch(clearSession)
      .finally(() => setChecking(false));
  }, [clearSession]);

  // Token kedaluwarsa (respons 401) -> keluar otomatis
  useEffect(() => {
    window.addEventListener('auth:unauthorized', clearSession);
    return () => window.removeEventListener('auth:unauthorized', clearSession);
  }, [clearSession]);

  const login = useCallback(async (username, password) => {
    const { token, user: me } = await authApi.login(username, password);
    tokenStore.set(token);
    localStorage.setItem(USER_KEY, JSON.stringify(me));
    setUser(me);
    return me;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({ user, isAuthenticated: Boolean(user), checking, login, logout }),
    [user, checking, login, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
