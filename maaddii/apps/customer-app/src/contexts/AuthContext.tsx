import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { api } from '../lib/api';
import type { User } from '../lib/types';

type Ctx = {
  user: User | null;
  isLoading: boolean;
  requestOtp: (phone: string) => Promise<{ debug_code?: string }>;
  verifyOtp: (phone: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
};

const C = createContext<Ctx>(null!);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const token = await SecureStore.getItemAsync('maaddii_token');
      if (!token) return setIsLoading(false);

      try {
        const { data } = await api.get<{ user: User }>('/auth/profile');
        setUser(data.user);
      } catch {
        await SecureStore.deleteItemAsync('maaddii_token');
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const requestOtp = async (phone: string) => {
    const { data } = await api.post<{ debug_code?: string }>('/auth/otp', {
      phone,
      role: 'customer',
    });
    return data;
  };

  const verifyOtp = async (phone: string, code: string) => {
    const { data } = await api.post<{ token: string; user: User }>('/auth/verify', {
      phone,
      code,
      role: 'customer',
    });
    await SecureStore.setItemAsync('maaddii_token', data.token);
    setUser(data.user);
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync('maaddii_token');
    setUser(null);
  };

  return <C.Provider value={{ user, isLoading, requestOtp, verifyOtp, logout }}>{children}</C.Provider>;
}

export const useAuth = () => useContext(C);