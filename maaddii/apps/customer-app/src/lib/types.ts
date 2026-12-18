export type User = { id: number; name: string; phone: string; role: string };

export type Merchant = {
  id: number;
  name: string;
  cover_image_url: string | null;
  is_open: boolean;
  avg_prep_minutes: number;
  min_order_amount: number | string;
  distance_km?: number;
  rating_avg?: number;
  rating_count?: number;
};

export type MenuItem = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
};

export type MenuCategory = { id: number; name: string; items: MenuItem[] };

export type CartLine = { item: MenuItem; quantity: number };

export type Order = {
  id: number;
  order_number: string;
  status: string;
  total: string;
  delivery_fee: string;
  created_at: string;
  payment_method: string;
  delivery_address_snapshot: { landmark: string; delivery_notes?: string };
  merchant?: { name: string; cover_image_url: string | null };
  rider?: { user: { name: string; phone: string } };
  items?: { name_snapshot: string; quantity: number; line_total: string }[];
};