import React, { createContext, useCallback, useContext, useState } from 'react';
import clsx from 'clsx';

type Kind = 'success' | 'error' | 'info';
type Toast = { id: number; kind: Kind; message: string };
const C = createContext<{ push: (kind: Kind, message: string) => void }>(null!);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((kind: Kind, message: string) => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s, { id, kind, message }]);
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 4000);
  }, []);
  return (
    <C.Provider value={{ push }}>
      {children}
      <div className="fixed bottom-4 right-4 space-y-2 z-50">
        {items.map((t) => (
          <div key={t.id} className={clsx(
            'px-4 py-3 rounded-lg shadow-lg text-sm text-white min-w-[280px]',
            t.kind === 'success' && 'bg-emerald-600',
            t.kind === 'error' && 'bg-red-600',
            t.kind === 'info' && 'bg-slate-800',
          )}>{t.message}</div>
        ))}
      </div>
    </C.Provider>
  );
}
export const useToast = () => useContext(C);