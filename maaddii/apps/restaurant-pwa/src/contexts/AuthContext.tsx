import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';

type Merchant = { id: number; name: string; is_open: boolean; is_active: boolean; commission_rate: string };
type User = { id: number; name: string; phone: string; email?: string };

type Ctx = {
  user: User | null;
  merchant: Merchant | null;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
  refreshMerchant: () => Promise<void>;
};

const C = createContext<Ctx>(null!);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const t = localStorage.getItem('maaddii_merchant_token');
    if (!t) return setIsLoading(false);

    api.get('/merchant/auth/me')
      .then((r) => { setUser(r.data.user); setMerchant(r.data.merchant); })
      .catch(() => localStorage.removeItem('maaddii_merchant_token'))
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (phone: string, password: string) => {
    const { data } = await api.post('/merchant/auth/login', { phone, password });
    localStorage.setItem('maaddii_merchant_token', data.token);
    setUser(data.user);
    setMerchant(data.merchant);
  };

  const logout = async () => {
    try { await api.post('/merchant/auth/logout'); } catch {}
    localStorage.removeItem('maaddii_merchant_token');
    setUser(null);
    setMerchant(null);
  };

  const refreshMerchant = async () => {
    const r = await api.get('/merchant/auth/me');
    setMerchant(r.data.merchant);
  };

  return <C.Provider value={{ user, merchant, login, logout, isLoading, refreshMerchant }}>{children}</C.Provider>;
}

export const useAuth = () => useContext(C);