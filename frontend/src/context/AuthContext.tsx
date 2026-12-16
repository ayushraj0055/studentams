import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient, getConnectionMode, type ConnectionMode } from '../services/apiClient';
import type { AppNotification, AuthUser } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  connectionMode: ConnectionMode;
  notifications: AppNotification[];
  unreadCount: number;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    rollNumber: string;
    phone?: string;
  }) => Promise<AuthUser>;
  logout: () => void;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: number | 'all') => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const USER_STORAGE_KEY = 'student_ams_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  });
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>(getConnectionMode);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const refreshNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      return;
    }
    try {
      const list = await apiClient.listNotifications();
      setNotifications(list);
    } catch {
      // keep existing notifications on transient errors
    }
  }, [user]);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiClient.login(email, password);
    setUser(res.user);
    setConnectionMode(res.mode);
    return res.user;
  }, []);

  const register = useCallback(
    async (payload: { fullName: string; email: string; password: string; rollNumber: string; phone?: string }) => {
      const res = await apiClient.register(payload);
      setUser(res.user);
      setConnectionMode(res.mode);
      return res.user;
    },
    []
  );

  const logout = useCallback(() => {
    apiClient.logout();
    setUser(null);
    setNotifications([]);
    setSearchQuery('');
  }, []);

  const markNotificationRead = useCallback(
    async (id: number | 'all') => {
      await apiClient.markNotificationRead(id);
      await refreshNotifications();
    },
    [refreshNotifications]
  );

  const unreadCount = notifications.filter((n) => n.is_read === 0).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        connectionMode,
        notifications,
        unreadCount,
        searchQuery,
        setSearchQuery,
        login,
        register,
        logout,
        refreshNotifications,
        markNotificationRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
