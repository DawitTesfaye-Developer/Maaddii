export const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-slate-100 text-slate-700',
  confirmed: 'bg-blue-100 text-blue-700',
  preparing: 'bg-amber-100 text-amber-700',
  ready_for_pickup: 'bg-violet-100 text-violet-700',
  rider_assigned: 'bg-cyan-100 text-cyan-700',
  picked_up: 'bg-emerald-100 text-emerald-700',
  delivered: 'bg-emerald-100 text-emerald-800',
  completed: 'bg-emerald-200 text-emerald-900',
  cancelled: 'bg-red-100 text-red-700',
};

export const STATUS_MARKER_COLORS: Record<string, string> = {
  confirmed: '#2563eb', preparing: '#d97706', ready_for_pickup: '#7c3aed',
  rider_assigned: '#0891b2', picked_up: '#059669',
};

export const ORDER_STATUSES = [
  'pending', 'confirmed', 'preparing', 'ready_for_pickup',
  'rider_assigned', 'picked_up', 'delivered', 'completed', 'cancelled',
] as const;

export const ADDIS_CENTER: [number, number] = [9.03, 38.74];