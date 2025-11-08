'use client';

import { createContext, useContext, useState, ReactNode } from 'react';
import { isAuthenticated as checkAuth, logout as logoutUtil } from './utils';

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, userId: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [{ isAuthenticated, isLoading }, setAuthState] = useState(() => ({
    isAuthenticated: checkAuth(),
    isLoading: false,
  }));

  const login = (token: string, userId: string) => {
    localStorage.setItem('token', token);
    localStorage.setItem('userId', userId);
    setAuthState((prev) => ({ ...prev, isAuthenticated: true }));
  };

  const logout = () => {
    logoutUtil();
    setAuthState((prev) => ({ ...prev, isAuthenticated: false }));
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
