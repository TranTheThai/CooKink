import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { clearAuthToken, getAuthToken, setAuthToken } from '../storage';
import { fetchCurrentUser } from '../services/auth';
import { normalizeAuthUser, type AuthUser } from '../types/auth';
import { registerForPushNotificationsAsync, registerPushTokenOnBackend, unregisterPushTokenOnBackend } from '../services/pushNotifications';

interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, user?: AuthUser | null) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
  updateUser: (user: AuthUser | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setTokenState] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearAuthState = useCallback(async () => {
    await clearAuthToken();
    setTokenState(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const bootstrapAuth = async () => {
      try {
        const storedToken = await getAuthToken();
        if (!storedToken) return;

        const currentUser = await fetchCurrentUser(storedToken);
        if (!isMounted) return;

        if (currentUser) {
          setTokenState(storedToken);
          setUser(currentUser);

          // Register push token
          setTimeout(async () => {
            const pushToken = await registerForPushNotificationsAsync();
            if (pushToken) {
              await registerPushTokenOnBackend(pushToken, storedToken);
            }
          }, 1000);
        } else {
          await clearAuthToken();
        }
      } catch {
        await clearAuthToken();
        if (isMounted) {
          setTokenState(null);
          setUser(null);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void bootstrapAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (nextToken: string, nextUser?: AuthUser | null) => {
    const normalizedUser = normalizeAuthUser(nextUser) || (await fetchCurrentUser(nextToken));
    await setAuthToken(nextToken);
    setTokenState(nextToken);
    setUser(normalizedUser);

    // Register push token
    setTimeout(async () => {
      const pushToken = await registerForPushNotificationsAsync();
      if (pushToken) {
        await registerPushTokenOnBackend(pushToken, nextToken);
      }
    }, 1000);
  }, []);

  const logout = useCallback(async () => {
    // Unregister push token before clearing token
    if (token) {
      try {
        const pushToken = await registerForPushNotificationsAsync();
        if (pushToken) {
          await unregisterPushTokenOnBackend(pushToken, token);
        }
      } catch (e) {
        console.error('Failed to unregister push token:', e);
      }
    }
    await clearAuthState();
  }, [clearAuthState, token]);

  const refreshUser = useCallback(async () => {
    if (!token) return null;

    try {
      const currentUser = await fetchCurrentUser(token);
      if (!currentUser) {
        await clearAuthState();
        return null;
      }

      setUser(currentUser);
      return currentUser;
    } catch {
      await clearAuthState();
      return null;
    }
  }, [clearAuthState, token]);

  const updateUser = useCallback((nextUser: AuthUser | null) => {
    setUser(normalizeAuthUser(nextUser));
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      isLoading,
      login,
      logout,
      refreshUser,
      updateUser,
    }),
    [isLoading, login, logout, refreshUser, token, updateUser, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
