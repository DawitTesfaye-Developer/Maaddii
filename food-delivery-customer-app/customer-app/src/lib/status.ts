import type { OrderStatus } from '../types';

export const TIMELINE: { key: OrderStatus; label: string }[] = [
  { key: 'placed', label: 'Order placed' },
  { key: 'accepted', label: 'Restaurant accepted' },
  { key: 'preparing', label: 'Preparing your food' },
  { key: 'ready', label: 'Ready for pickup' },
  { key: 'picked_up', label: 'On the way' },
  { key: 'delivered', label: 'Delivered' },
];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: 'Waiting for restaurant',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready: 'Ready for pickup',
  picked_up: 'On the way',
  delivered: 'Delivered',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

export const isActive = (s: OrderStatus) => !['delivered', 'rejected', 'cancelled'].includes(s);
