import { create } from 'zustand';
import type { Addon, MenuItem } from '../types';

export interface CartLine {
  key: string;                       // item id + sorted addon ids
  item: Pick<MenuItem, 'id' | 'name' | 'price'>;
  addons: Addon[];
  quantity: number;
}

interface CartState {
  restaurantId: number | null;
  restaurantName: string | null;
  lines: CartLine[];
  add: (restaurant: { id: number; name: string }, item: MenuItem, addons: Addon[], quantity: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  clear: () => void;
}

export const lineUnit = (l: CartLine) => l.item.price + l.addons.reduce((s, a) => s + a.price, 0);
export const cartSubtotal = (lines: CartLine[]) => lines.reduce((s, l) => s + lineUnit(l) * l.quantity, 0);
export const cartCount = (lines: CartLine[]) => lines.reduce((s, l) => s + l.quantity, 0);

export const useCart = create<CartState>((set) => ({
  restaurantId: null,
  restaurantName: null,
  lines: [],

  add: (restaurant, item, addons, quantity) =>
    set((state) => {
      // a cart holds one restaurant at a time
      const base = state.restaurantId === restaurant.id ? state.lines : [];
      const key = `${item.id}:${addons.map((a) => a.id).sort((a, b) => a - b).join(',')}`;
      const existing = base.find((l) => l.key === key);
      const lines = existing
        ? base.map((l) => (l.key === key ? { ...l, quantity: l.quantity + quantity } : l))
        : [...base, { key, item: { id: item.id, name: item.name, price: item.price }, addons, quantity }];
      return { restaurantId: restaurant.id, restaurantName: restaurant.name, lines };
    }),

  setQuantity: (key, quantity) =>
    set((state) => {
      const lines = state.lines
        .map((l) => (l.key === key ? { ...l, quantity } : l))
        .filter((l) => l.quantity > 0);
      return lines.length ? { lines } : { lines, restaurantId: null, restaurantName: null };
    }),

  clear: () => set({ lines: [], restaurantId: null, restaurantName: null }),
}));
