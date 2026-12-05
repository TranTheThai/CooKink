import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/client';
import { toUserProfile, type UserProfile } from '../services/userService';
import { clearAdminSessions } from '../utils/adminSession';

export type AuthUser = UserProfile;

interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (token: string, user: AuthUser | null) => void;
  logout: () => void;
  refreshUser: () => Promise<AuthUser | null>;
  updateUser: (updatedUser: AuthUser) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const AUTH_TOKEN_KEY = 'cookink-auth-token';
const AUTH_USER_KEY = 'cookink-auth-user';

const readStoredToken = () => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(AUTH_TOKEN_KEY);
};

const readStoredUser = () => {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(AUTH_USER_KEY);
  if (!raw) return null;
  try {
    return toUserProfile(JSON.parse(raw));
  } catch {
    return null;
  }
};

const fetchCurrentUser = async (authToken: string) => {
  const response = await api.get('/auth/me', {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  return toUserProfile(response.data);
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(readStoredToken);
  const [user, setUser] = useState<AuthUser | null>(readStoredUser);

  const persistUser = useCallback((nextUser: AuthUser | null) => {
    if (typeof window === 'undefined') return;
    if (nextUser) {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(AUTH_USER_KEY);
    }
  }, []);

  const persistToken = useCallback((nextToken: string | null) => {
    if (typeof window === 'undefined') return;
    if (nextToken) localStorage.setItem(AUTH_TOKEN_KEY, nextToken);
    else localStorage.removeItem(AUTH_TOKEN_KEY);
  }, []);

  const clearAuthState = useCallback(() => {
    persistToken(null);
    persistUser(null);
    clearAdminSessions();
    setToken(null);
    setUser(null);
  }, [persistToken, persistUser]);

  const refreshUser = useCallback(async () => {
    if (!token) return null;

    try {
      const normalized = await fetchCurrentUser(token);
      if (!normalized) {
        clearAuthState();
        return null;
      }

      setUser(normalized);
      persistUser(normalized);
      return normalized;
    } catch (error: any) {
      const status = Number(error?.response?.status || 0);
      if (status === 401 || status === 404) {
        clearAuthState();
      }
      throw error;
    }
  }, [clearAuthState, persistUser, token]);

  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;

    const syncCurrentUser = async () => {
      try {
        const normalized = await fetchCurrentUser(token);
        if (cancelled) return;
        if (!normalized) {
          clearAuthState();
          return;
        }

        setUser(normalized);
        persistUser(normalized);
      } catch (error: any) {
        if (cancelled) return;
        const status = Number(error?.response?.status || 0);
        if (status === 401 || status === 404) {
          clearAuthState();
        }
      }
    };

    void syncCurrentUser();
    return () => {
      cancelled = true;
    };
  }, [clearAuthState, persistUser, token]);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      login: (nextToken: string, nextUser: AuthUser | null) => {
        const normalizedUser = toUserProfile(nextUser);
        persistToken(nextToken);
        persistUser(normalizedUser);
        setToken(nextToken);
        setUser(normalizedUser);
      },
      logout: clearAuthState,
      refreshUser,
      updateUser: (updatedUser: AuthUser) => {
        const normalizedUser = toUserProfile(updatedUser);
        if (normalizedUser) {
          persistUser(normalizedUser);
          setUser(normalizedUser);
        }
      },
    }),
    [clearAuthState, persistToken, persistUser, refreshUser, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
