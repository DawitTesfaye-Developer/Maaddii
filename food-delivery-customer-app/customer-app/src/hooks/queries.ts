import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Address, Order, Paginated, Quote, Restaurant } from '../types';

export function useRestaurants(coords: { lat: number; lng: number } | null, q: string) {
  return useInfiniteQuery({
    queryKey: ['restaurants', coords && [coords.lat.toFixed(3), coords.lng.toFixed(3)], q],
    enabled: !!coords,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api<Paginated<Restaurant>>(
        `/customer/restaurants?lat=${coords!.lat}&lng=${coords!.lng}&page=${pageParam}${q ? `&q=${encodeURIComponent(q)}` : ''}`,
      ),
    getNextPageParam: (last) => (last.next_page_url ? last.current_page + 1 : undefined),
  });
}

export const useRestaurant = (id: number) =>
  useQuery({ queryKey: ['restaurant', id], queryFn: () => api<Restaurant>(`/customer/restaurants/${id}`) });

export const useAddresses = () =>
  useQuery({ queryKey: ['addresses'], queryFn: () => api<Address[]>('/customer/addresses') });

export function useCreateAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { label: string; address: string; lat: number; lng: number }) =>
      api<Address>('/customer/addresses', { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['addresses'] }),
  });
}

export interface CartPayload {
  restaurant_id: number;
  address_id: number;
  tip: number;
  coupon_code?: string;
  items: { menu_item_id: number; quantity: number; addon_ids: number[] }[];
}

export const useQuote = (payload: CartPayload | null) =>
  useQuery({
    queryKey: ['quote', payload],
    enabled: !!payload,
    queryFn: () => api<Quote>('/customer/orders/quote', { method: 'POST', body: payload }),
    retry: false,
  });

export function usePlaceOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ payload, key }: { payload: CartPayload & { payment_method: 'cash' | 'card'; notes?: string }; key: string }) =>
      api<{ data: Order } | Order>('/customer/orders', { method: 'POST', body: payload, headers: { 'Idempotency-Key': key } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });
}

export const useOrders = () =>
  useQuery({
    queryKey: ['orders'],
    queryFn: () => api<{ data: Order[] }>('/customer/orders'),
  });

export const useOrder = (id: number) =>
  useQuery({
    queryKey: ['order', id],
    queryFn: () => api<{ data: Order }>(`/customer/orders/${id}`).then((r) => r.data),
    refetchInterval: 20000, // safety net if the socket drops
  });

export function useCancelOrder(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api(`/customer/orders/${id}/cancel`, { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['order', id] });
      qc.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}
