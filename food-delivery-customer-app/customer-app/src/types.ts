export type Role = 'customer' | 'driver' | 'restaurant' | 'admin';

export interface User { id: number; name: string; phone: string; role: Role }

export interface Addon { id: number; name: string; price: number }
export interface AddonGroup { id: number; name: string; min_select: number; max_select: number; addons: Addon[] }
export interface MenuItem {
  id: number; name: string; description: string | null; price: number; image: string | null;
  addon_groups: AddonGroup[];
}
export interface Category { id: number; name: string; items: MenuItem[] }

export interface Restaurant {
  id: number; name: string; address: string; logo: string | null; cuisine: string | null;
  is_open: boolean; avg_prep_minutes: number; rating_avg: string; rating_count: number;
  distance_m?: number; lat: number; lng: number; categories?: Category[];
}

export interface Address { id: number; label: string; address: string; lat: number; lng: number }

export type OrderStatus =
  | 'placed' | 'accepted' | 'preparing' | 'ready' | 'picked_up' | 'delivered' | 'rejected' | 'cancelled';

export interface Order {
  id: number; code: string; status: OrderStatus;
  subtotal: number; delivery_fee: number; discount: number; tip: number; total: number;
  payment_method: 'cash' | 'card'; payment_status: string; notes: string | null; placed_at: string;
  has_driver: boolean;
  restaurant?: { id: number; name: string; lat?: number; lng?: number };
  address?: { label: string; address: string; lat: number; lng: number };
  driver?: { name: string; phone: string; vehicle: string; lat: number | null; lng: number | null } | null;
  items?: { name: string; quantity: number; unit_price: number; addons: { name: string; price: number }[] }[];
  history?: { status: OrderStatus; at: string }[];
}

export interface Quote {
  subtotal: number; delivery_fee: number; tip: number; discount: number; total: number; distance_km: number;
}

export interface Paginated<T> { data: T[]; current_page: number; next_page_url: string | null }
