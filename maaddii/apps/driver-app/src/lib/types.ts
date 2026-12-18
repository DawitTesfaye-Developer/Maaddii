export type RiderUser = { id: number; name: string; phone: string; role: string };

export type AssignedOrder = {
  order_id: number;
  order_number: string;
  total: number;
  delivery_fee: number;
  merchant: { id: number; name: string; phone: string };
  customer: { name: string; phone: string };
  delivery_address: { landmark: string; delivery_notes?: string; lat: number; lng: number };
  expires_in_seconds: number;
};

export type ActiveOrder = {
  id: number;
  order_number: string;
  status: 'ready_for_pickup' | 'rider_assigned' | 'picked_up';
  total: string;
  delivery_fee: string;
  merchant: { id: number; name: string; phone: string; avg_prep_minutes: number };
  customer: { id: number; name: string; phone: string };
  delivery_address_snapshot: { landmark: string; delivery_notes?: string; lat: number; lng: number };
  items: { name_snapshot: string; quantity: number }[];
};