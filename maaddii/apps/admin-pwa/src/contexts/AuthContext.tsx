import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';

type AdminUser = { id: number; name: string; phone: string; email?: string; role: string };
type Ctx = {
  user: AdminUser | null;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
};
const C = createContext<Ctx>(null!);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const t = localStorage.getItem('maaddii_admin_token');
    if (!t) return setIsLoading(false);
    api.get<AdminUser>('/admin/auth/profile')
      .then((r) => setUser(r.data))
      .catch(() => localStorage.removeItem('maaddii_admin_token'))
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (phone: string, password: string) => {
    const { data } = await api.post<{ token: string; user: AdminUser }>(
      '/admin/auth/login', { phone, password });
    localStorage.setItem('maaddii_admin_token', data.token);
    setUser(data.user);
  };

  const logout = async () => {
    try { await api.post('/admin/auth/logout'); } catch {}
    localStorage.removeItem('maaddii_admin_token');
    setUser(null);
  };

  return <C.Provider value={{ user, login, logout, isLoading }}>{children}</C.Provider>;
}
export const useAuth = () => useContext(C);