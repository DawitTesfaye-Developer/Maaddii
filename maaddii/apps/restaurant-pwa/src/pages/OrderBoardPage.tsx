import { useEffect, useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { echo } from '../lib/echo';
import { useAuth } from '../contexts/AuthContext';

type OrderItem = { name: string; quantity: number; unit_price: number; line_total: number };
type Order = {
  id: number;
  order_number: string;
  status: string;
  total: number;
  created_at: string;
  customer: { id: number; name: string; phone: string };
  delivery_address_snapshot: { landmark: string; delivery_notes?: string };
  items: OrderItem[];
};

export default function OrderBoardPage() {
  const { merchant } = useAuth();
  const qc = useQueryClient();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [rejectOrderId, setRejectOrderId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const { data: orders = [] } = useQuery({
    queryKey: ['merchant-orders-active'],
    queryFn: () => api.get<Order[]>('/merchant/orders/active').then((r) => r.data),
    refetchInterval: 20_000, // fallback when Reverb is down
  });

  useEffect(() => {
    if (!merchant) return;
    const ch = echo.private(`merchant.${merchant.id}`);
    ch.listen('.OrderStatusChanged', (e: any) => {
      qc.invalidateQueries({ queryKey: ['merchant-orders-active'] });
      if (e.to === 'pending') {
        audioRef.current?.play().catch(() => {});
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('New order', { body: `Order ${e.order_number} just arrived` });
        }
      }
    });
    return () => { echo.leave(`merchant.${merchant.id}`); };
  }, [merchant, qc]);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const accept = useMutation({
    mutationFn: (id: number) => api.patch(`/merchant/orders/${id}/accept`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['merchant-orders-active'] }),
  });

  const markReady = useMutation({
    mutationFn: (id: number) => api.patch(`/merchant/orders/${id}/ready`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['merchant-orders-active'] }),
  });

  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      api.patch(`/merchant/orders/${id}/reject`, { reason }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['merchant-orders-active'] });
      setRejectOrderId(null);
      setRejectReason('');
    },
  });

  const columns: Record<string, Order[]> = {
    pending: orders.filter((o) => o.status === 'pending'),
    preparing: orders.filter((o) => ['confirmed', 'preparing'].includes(o.status)),
    ready: orders.filter((o) => o.status === 'ready_for_pickup'),
  };

  return (
    <div className="min-h-screen bg-surface p-6">
      <audio ref={audioRef} src="/alert.mp3" preload="auto" />

      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-ink tracking-tight">Kitchen Display</h1>
          <p className="text-slate-500 text-sm mt-1">Managing active orders in real-time</p>
        </div>
        <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-100">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
          </span>
          <span className="text-sm font-semibold text-slate-700">Live</span>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <Column title="New Orders" count={columns.pending.length} accent="bg-amber-400" bg="bg-amber-50">
          {columns.pending.map((o) => (
            <OrderCard key={o.id} order={o}>
              <div className="flex gap-3 mt-4">
                <button className="btn-primary flex-1 shadow-brand/20" disabled={accept.isPending} onClick={() => accept.mutate(o.id)}>
                  Accept Order
                </button>
                <button className="btn-danger px-4" onClick={() => setRejectOrderId(o.id)}>✕</button>
              </div>
            </OrderCard>
          ))}
        </Column>

        <Column title="Preparing" count={columns.preparing.length} accent="bg-blue-500" bg="bg-blue-50">
          {columns.preparing.map((o) => (
            <OrderCard key={o.id} order={o}>
              <button className="btn-ghost w-full mt-4 border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100" disabled={markReady.isPending} onClick={() => markReady.mutate(o.id)}>
                Mark Ready for Pickup
              </button>
            </OrderCard>
          ))}
        </Column>

        <Column title="Ready for Rider" count={columns.ready.length} accent="bg-emerald-500" bg="bg-emerald-50">
          {columns.ready.map((o) => (
            <OrderCard key={o.id} order={o}>
              <div className="mt-4 p-3 bg-emerald-50 rounded-xl border border-emerald-100 flex items-center gap-2 text-emerald-700 text-sm font-medium">
                <span className="animate-bounce">🛵</span> Waiting for rider pickup...
              </div>
            </OrderCard>
          ))}
        </Column>
      </div>

      {/* Reject Modal (unchanged logic, improved UI) */}
      {rejectOrderId !== null && (
        <div className="fixed inset-0 bg-ink/40 backdrop-blur-sm flex items-center justify-center p-4 z-50" onClick={() => setRejectOrderId(null)}>
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-float" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-1">Reject Order</h2>
            <p className="text-sm text-slate-500 mb-4">Let the customer know why you can't fulfill this order.</p>
            <textarea className="input mb-4" rows={3} placeholder="e.g., Out of ingredients..." value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
            <div className="flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => setRejectOrderId(null)}>Cancel</button>
              <button className="btn-primary bg-red-500 hover:bg-red-600 shadow-red-500/20" disabled={reject.isPending || rejectReason.trim().length < 3} onClick={() => reject.mutate({ id: rejectOrderId, reason: rejectReason.trim() })}>
                {reject.isPending ? 'Rejecting…' : 'Reject Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Column({ title, count, accent, bg, children }: any) {
  return (
    <div className={`rounded-3xl p-4 ${bg} border border-white/50 min-h-[60vh]`}>
      <div className="flex items-center justify-between mb-4 px-1">
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${accent}`} />
          <h2 className="font-bold text-ink">{title}</h2>
        </div>
        <span className="bg-white/60 text-slate-600 font-bold text-xs px-2.5 py-1 rounded-lg">{count}</span>
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function OrderCard({ order, children }: any) {
  const age = Math.round((Date.now() - new Date(order.created_at).getTime()) / 60000);
  const isUrgent = age > 15 && order.status === 'pending';

  return (
    <div className={`card p-5 relative overflow-hidden transition-all hover:-translate-y-1 ${isUrgent ? 'border-red-200 shadow-red-100' : ''}`}>
      {isUrgent && <div className="absolute top-0 left-0 w-full h-1 bg-red-500" />}
      
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2">
          <span className="bg-slate-100 text-slate-600 font-bold text-xs px-2 py-1 rounded-md">#{order.order_number}</span>
        </div>
        <div className={`text-xs font-bold px-2 py-1 rounded-md ${isUrgent ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-500'}`}>
          {age}m ago
        </div>
      </div>

      <div className="text-sm font-medium text-slate-700 mb-1 truncate">{order.customer.name}</div>
      <div className="text-xs text-slate-500 truncate mb-4">📍 {order.delivery_address_snapshot.landmark}</div>

      <div className="bg-slate-50 rounded-xl p-3 mb-3">
        <ul className="text-sm space-y-2">
          {order.items.map((it: any, i: number) => (
            <li key={i} className="flex justify-between items-start gap-2">
              <span className="font-bold text-brand min-w-[20px]">{it.quantity}×</span>
              <span className="flex-1 text-slate-700">{it.name}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex justify-between items-center pt-2">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Total</span>
        <span className="font-extrabold text-ink">{order.total.toLocaleString()} ETB</span>
      </div>

      {children}
    </div>
  );
}