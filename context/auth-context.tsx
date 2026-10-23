'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  LoginPayload,
  RegisterPayload,
  loginUser,
  registerUser,
  setAuthSession,
  getAuthSession,
  clearAuthSession,
} from '@/lib/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();

  useEffect(() => {
    const session = getAuthSession();
    if (session.user && session.token) {
      setUser(session.user);
      setToken(session.token);
      document.cookie = `ugc_auth_token=${session.token}; path=/; max-age=86400; SameSite=Lax`;
      document.cookie = `ugc_auth_role=${session.user.role}; path=/; max-age=86400; SameSite=Lax`;
    }
    setIsLoading(false);
  }, []);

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
