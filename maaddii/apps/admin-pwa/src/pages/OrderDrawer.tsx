import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Spinner, StatusBadge, Modal } from '../components/ui';
import { useToast } from '../contexts/ToastContext';
import { ORDER_STATUSES } from '../lib/constants';
import { fmtDate, fmtMoney } from '../lib/utils';

export default function OrderDrawer({ orderId, onClose }: { orderId: number; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [showForce, setShowForce] = useState(false);
  const [showReassign, setShowReassign] = useState(false);
  const [forceStatus, setForceStatus] = useState('cancelled');
  const [reason, setReason] = useState('');
  const [riderId, setRiderId] = useState<number | ''>('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-order', orderId],
    queryFn: () => api.get(`/admin/orders/${orderId}`).then((r) => r.data),
  });

  const forceMut = useMutation({
    mutationFn: () => api.patch(`/admin/orders/${orderId}/status`, { status: forceStatus, reason }),
    onSuccess: () => {
      toast.push('success', 'Order status updated.');
      qc.invalidateQueries({ queryKey: ['admin-order', orderId] });
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
      qc.invalidateQueries({ queryKey: ['admin-kpis'] });
      setShowForce(false);
      setReason('');
    },
    onError: (e: any) => toast.push('error', e.response?.data?.message ?? 'Failed.'),
  });

  const reassignMut = useMutation({
    mutationFn: () => api.patch(`/admin/orders/${orderId}/reassign`, { rider_id: Number(riderId), reason }),
    onSuccess: () => {
      toast.push('success', 'Rider reassigned.');
      qc.invalidateQueries({ queryKey: ['admin-order', orderId] });
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
      setShowReassign(false);
      setReason('');
    },
    onError: (e: any) => toast.push('error', e.response?.data?.message ?? 'Failed.'),
  });

  const order = data?.order;

  return (
    <div className="fixed inset-0 z-30 bg-black/40" onClick={onClose}>
      <aside
        className="absolute right-0 top-0 h-full w-full max-w-xl bg-white shadow-xl overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b px-5 py-3 flex items-center justify-between z-10">
          <h2 className="font-semibold text-ink">Order details</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700" aria-label="Close">✕</button>
        </div>

        {isLoading && <div className="p-5"><Spinner /></div>}

        {order && (
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-lg font-bold">{order.order_number}</div>
                <div className="text-sm text-slate-500">{fmtDate(order.created_at)}</div>
              </div>
              <StatusBadge status={order.status} />
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><div className="text-xs text-slate-500">Total</div>{fmtMoney(order.total)}</div>
              <div><div className="text-xs text-slate-500">Payment</div>{order.payment_method} / {order.payment_status}</div>
              <div><div className="text-xs text-slate-500">Merchant</div>{order.merchant?.name}</div>
              <div><div className="text-xs text-slate-500">Rider</div>{order.rider?.user?.name ?? '—'}</div>
            </div>

            <div>
              <div className="text-xs text-slate-500 mb-1">Delivery address</div>
              <div className="text-sm">
                <div>{order.delivery_address_snapshot?.landmark}</div>
                {order.delivery_address_snapshot?.delivery_notes && (
                  <div className="text-slate-500">{order.delivery_address_snapshot.delivery_notes}</div>
                )}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 mb-1">Items</div>
              <ul className="text-sm space-y-1">
                {order.items?.map((it: any) => (
                  <li key={it.id} className="flex justify-between">
                    <span>{it.quantity}× {it.name_snapshot}</span>
                    <span>{fmtMoney(it.line_total)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="text-xs text-slate-500 mb-1">Timeline</div>
              <ol className="text-sm space-y-1 border-l-2 border-slate-200 pl-3">
                {order.statusEvents?.map((ev: any) => (
                  <li key={ev.id}>
                    <span className="font-medium">{ev.to_status}</span>
                    <span className="text-xs text-slate-500"> · {fmtDate(ev.created_at)} · {ev.actor_type}</span>
                    {ev.metadata?.reason && <div className="text-xs text-slate-500">{ev.metadata.reason}</div>}
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex gap-2 pt-4 border-t">
              <button className="btn-primary" onClick={() => setShowForce(true)}>Force status</button>
              <button className="btn-ghost" onClick={() => setShowReassign(true)}>Reassign rider</button>
            </div>
          </div>
        )}

        <Modal
          open={showForce}
          title="Force status change"
          onClose={() => setShowForce(false)}
          footer={
            <>
              <button className="btn-ghost" onClick={() => setShowForce(false)}>Cancel</button>
              <button
                className="btn-danger"
                disabled={forceMut.isPending || reason.length < 5}
                onClick={() => forceMut.mutate()}
              >
                {forceMut.isPending ? 'Working…' : 'Apply'}
              </button>
            </>
          }
        >
          <label className="block text-sm mb-1">New status</label>
          <select className="input mb-3" value={forceStatus} onChange={(e) => setForceStatus(e.target.value)}>
            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <label className="block text-sm mb-1">Reason (min 5 chars)</label>
          <textarea className="input" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Modal>

        <Modal
          open={showReassign}
          title="Reassign rider"
          onClose={() => setShowReassign(false)}
          footer={
            <>
              <button className="btn-ghost" onClick={() => setShowReassign(false)}>Cancel</button>
              <button
                className="btn-primary"
                disabled={reassignMut.isPending || !riderId || reason.length < 5}
                onClick={() => reassignMut.mutate()}
              >
                {reassignMut.isPending ? 'Working…' : 'Reassign'}
              </button>
            </>
          }
        >
          <label className="block text-sm mb-1">Available rider</label>
          <select className="input mb-3" value={riderId} onChange={(e) => setRiderId(e.target.value ? Number(e.target.value) : '')}>
            <option value="">— select —</option>
            {data?.available_riders?.map((r: any) => (
              <option key={r.id} value={r.id}>{r.user?.name} · {r.user?.phone} · ⭐ {r.rating}</option>
            ))}
          </select>
          <label className="block text-sm mb-1">Reason</label>
          <textarea className="input" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Modal>
      </aside>
    </div>
  );
}