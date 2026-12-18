import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CartLine, Merchant, MenuItem } from '../lib/types';

type Ctx = {
  merchant: Merchant | null;
  lines: CartLine[];
  setMerchant: (m: Merchant | null) => void;
  add: (merchant: Merchant, item: MenuItem) => void;
  increment: (itemId: number) => void;
  decrement: (itemId: number) => void;
  remove: (itemId: number) => void;
  clear: () => void;
  subtotal: number;
  itemCount: number;
};

const C = createContext<Ctx>(null!);
const KEY = 'maaddii_cart_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [merchant, setMerchantState] = useState<Merchant | null>(null);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem(KEY);
      if (raw) {
        const { merchant, lines } = JSON.parse(raw);
        setMerchantState(merchant);
        setLines(lines);
      }
      setHydrated(true);
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(KEY, JSON.stringify({ merchant, lines }));
  }, [merchant, lines, hydrated]);

  const setMerchant = (m: Merchant | null) => {
    if (m?.id !== merchant?.id) {
      setLines([]);
    }
    setMerchantState(m);
  };

  const add = (m: Merchant, item: MenuItem) => {
    if (m.id !== merchant?.id) {
      setLines([{ item, quantity: 1 }]);
      setMerchantState(m);
      return;
    }
    setLines((prev) => {
      const existing = prev.find((l) => l.item.id === item.id);
      if (existing) {
        return prev.map((l) => (l.item.id === item.id ? { ...l, quantity: l.quantity + 1 } : l));
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const increment = (itemId: number) => {
    setLines((prev) => prev.map((l) => (l.item.id === itemId ? { ...l, quantity: l.quantity + 1 } : l)));
  };

  const decrement = (itemId: number) => {
    setLines((prev) =>
      prev
        .map((l) => (l.item.id === itemId ? { ...l, quantity: l.quantity - 1 } : l))
        .filter((l) => l.quantity > 0)
    );
  };

  const remove = (itemId: number) => {
    setLines((prev) => prev.filter((l) => l.item.id !== itemId));
  };

  const clear = () => {
    setLines([]);
    setMerchantState(null);
  };

  const subtotal = lines.reduce((sum, l) => sum + l.item.price * l.quantity, 0);
  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);

  return (
    <C.Provider value={{ merchant, lines, setMerchant, add, increment, decrement, remove, clear, subtotal, itemCount }}>
      {children}
    </C.Provider>
  );
}

export const useCart = () => useContext(C);