'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  LoginPayload,
  RegisterPayload,
  loginUser,
  registerUser,
  getProfile,
  setAuthSession,
  getAuthSession,
  clearAuthSession,
  AUTH_SESSION_REJECTED,
  toStoredUser,
  sessionCookieAttributes,
} from '@/lib/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => void;
  updateUser: (updatedData: Partial<User>) => void;
  refreshUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const sessionToken = getAuthSession().token;
    if (!sessionToken) return null;
    try {
      const res = await getProfile();
      if (res?.data && getAuthSession().token === sessionToken) {
        setUser(res.data);
        if (typeof window !== 'undefined') {
          localStorage.setItem('ugc_auth_user', JSON.stringify(toStoredUser(res.data)));
          document.cookie = `ugc_auth_role=${res.data.role}; ${sessionCookieAttributes()}`;
          document.cookie = `ugc_auth_masterrole=${res.data.masterrole ? 'true' : 'false'}; ${sessionCookieAttributes()}`;
        }
        return res.data;
      }
    } catch {
      // Ignora erro silencioso se offline ou token inválido
    }
    return null;
  }, []);

  const updateUser = useCallback((updatedData: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return null;
      const merged = { ...prev, ...updatedData };
      if (typeof window !== 'undefined') {
        localStorage.setItem('ugc_auth_user', JSON.stringify(toStoredUser(merged)));
        if (updatedData.role) {
          document.cookie = `ugc_auth_role=${updatedData.role}; ${sessionCookieAttributes()}`;
        }
        if (updatedData.masterrole !== undefined) {
          document.cookie = `ugc_auth_masterrole=${updatedData.masterrole ? 'true' : 'false'}; ${sessionCookieAttributes()}`;
        }
      }
      return merged;
    });
  }, []);

  useEffect(() => {
    const handleSessionRejected = () => {
      setUser(null);
      setToken(null);
      const { pathname, search } = window.location;
      if (pathname.startsWith('/auth/')) return;
      const redirect = encodeURIComponent(pathname + search);
      router.replace(`/auth/login?expired=1&redirect=${redirect}`);
    };
    window.addEventListener(AUTH_SESSION_REJECTED, handleSessionRejected);

    const session = getAuthSession();
    if (session.token) {
      setToken(session.token);
      void refreshUser().finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
    return () => window.removeEventListener(AUTH_SESSION_REJECTED, handleSessionRejected);
  }, [refreshUser, router]);

  const login = useCallback(
    async (payload: LoginPayload): Promise<User> => {
      const response = await loginUser(payload);
      const authData = response.data;

      setAuthSession(authData);
      setUser(authData.user);
      setToken(authData.token);

      return authData.user;
    },
    []
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<User> => {
      const response = await registerUser(payload);
      const authData = response.data;

      setAuthSession(authData);
      setUser(authData.user);
      setToken(authData.token);

      return authData.user;
    },
    []
  );

  const logout = useCallback(() => {
    clearAuthSession();
    setUser(null);
    setToken(null);
    router.push('/auth/login');
  }, [router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!user && !!token,
        login,
        register,
        logout,
        updateUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um <AuthProvider />');
  }
  return context;
}
