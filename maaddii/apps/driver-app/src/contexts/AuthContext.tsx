import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';

const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api').replace(/\/$/, '');

const api = {
  async get<T>(path: string): Promise<{ data: T }> {
    const token = await SecureStore.getItemAsync('maaddii_driver_token');
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data?.message || 'Request failed');
    return { data };
  },

  async post<T>(path: string, body: unknown): Promise<{ data: T }> {
    const token = await SecureStore.getItemAsync('maaddii_driver_token');
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data?.message || 'Request failed');
    return { data };
  },
};

type RiderUser = {
  id: string;
  name?: string;
  phone?: string;
  role?: string;
  [key: string]: unknown;
};

type Ctx = {
  user: RiderUser | null;
  isLoading: boolean;
  requestOtp: (phone: string) => Promise<{ debug_code?: string }>;
  verifyOtp: (phone: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
};

const C = createContext<Ctx>(null!);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<RiderUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const token = await SecureStore.getItemAsync('maaddii_driver_token');
      if (!token) return setIsLoading(false);
      try {
        const { data } = await api.get<{ user: RiderUser }>('/auth/profile');
        setUser(data.user);
      } catch {
        await SecureStore.deleteItemAsync('maaddii_driver_token');
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const requestOtp = async (phone: string) => {
    const { data } = await api.post<{ debug_code?: string }>('/auth/otp', { phone, role: 'rider' });
    return data;
  };

  const verifyOtp = async (phone: string, code: string) => {
    const { data } = await api.post<{ token: string; user: RiderUser }>('/auth/verify', {
      phone, code, role: 'rider',
    });
    await SecureStore.setItemAsync('maaddii_driver_token', data.token);
    setUser(data.user);
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync('maaddii_driver_token');
    setUser(null);
  };

  return <C.Provider value={{ user, isLoading, requestOtp, verifyOtp, logout }}>{children}</C.Provider>;
}

export const useAuth = () => useContext(C);