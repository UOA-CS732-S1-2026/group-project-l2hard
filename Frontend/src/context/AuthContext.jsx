import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { clearAuth, getStoredUser, getToken, saveAuth } from '../utils/auth.js';
import { getCurrentUser } from '../services/authApi.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [token, setToken] = useState(() => getToken());
  const [loading, setLoading] = useState(Boolean(getToken()));

  const refreshCurrentUser = useCallback(async () => {
    const currentToken = getToken();

    if (!currentToken) {
      setToken('');
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      setLoading(true);
      const result = await getCurrentUser();
      const latestUser = result?.data || null;

      if (latestUser) {
        saveAuth({ token: currentToken, user: latestUser }, { silent: true });
        setToken(currentToken);
        setUser(latestUser);
      }

      return latestUser;
    } catch {
      clearAuth({ silent: true });
      setToken('');
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback((authPayload) => {
    saveAuth(authPayload);
    setToken(authPayload?.token || '');
    setUser(authPayload?.user || null);
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    setToken('');
    setUser(null);
  }, []);

  useEffect(() => {
    refreshCurrentUser();
  }, [refreshCurrentUser]);

  useEffect(() => {
    const syncAuth = () => {
      setToken(getToken());
      setUser(getStoredUser());
    };

    window.addEventListener('forkcast-auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);

    return () => {
      window.removeEventListener('forkcast-auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(token && user),
      isAdmin: user?.role === 'admin',
      login,
      logout,
      refreshCurrentUser,
    }),
    [user, token, loading, login, logout, refreshCurrentUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
};
