import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../lib/api';
import { Spinner, ErrorState, StatusBadge } from '../components/ui';
import { useToast } from '../contexts/ToastContext';
import { fmtDate, fmtMoney, promptReason } from '../lib/utils';

export default function MerchantDetailPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const toast = useToast();
  const [commission, setCommission] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-merchant', id],
    queryFn: () => api.get(`/admin/merchants/${id}`).then((r) => r.data),
  });

  const update = useMutation({
    mutationFn: () => api.patch(`/admin/merchants/${id}`, {
      commission_rate: Number(commission),
      reason: 'Commission updated by admin',
    }),
    onSuccess: () => {
      toast.push('success', 'Merchant updated.');
      qc.invalidateQueries({ queryKey: ['admin-merchant', id] });
    },
    onError: (e: any) => toast.push('error', e.response?.data?.message ?? 'Failed.'),
  });

  const suspend = useMutation({
    mutationFn: (reason: string) => api.post(`/admin/merchants/${id}/suspend`, { reason }),
    onSuccess: () => {
      toast.push('success', 'Merchant suspended.');
      qc.invalidateQueries({ queryKey: ['admin-merchant', id] });
    },
  });

  if (isLoading) return <div className="p-6"><Spinner /></div>;
  if (isError || !data) return <div className="p-6"><ErrorState message="Failed to load merchant." onRetry={refetch} /></div>;

  const m = data.merchant;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link to="/merchants" className="text-sm text-brand hover:underline">← Merchants</Link>
          <h1 className="text-2xl font-bold text-ink">{m.name}</h1>
          <div className="text-sm text-slate-500">Owner: {m.owner?.name} · {m.owner?.phone}</div>
        </div>
        <span className={`badge ${m.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
          {m.is_active ? 'active' : 'suspended'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="card p-4">
          <div className="text-xs text-slate-500">Orders (30d)</div>
          <div className="text-2xl font-bold">{data.stats.orders_30d}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500">GMV (30d)</div>
          <div className="text-2xl font-bold">{fmtMoney(data.stats.gmv_30d)}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500 mb-1">Commission rate</div>
          <div className="flex items-center gap-2">
            <input className="input w-24" type="number" value={commission ?? m.commission_rate}
              onChange={(e) => setCommission(e.target.value)} />
            <span>%</span>
            {commission != null && commission !== m.commission_rate && (
              <button className="btn-primary" disabled={update.isPending} onClick={() => update.mutate()}>Save</button>
            )}
          </div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500">Rating</div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold">
              {Number(m.rating_avg ?? 5).toFixed(1)}
            </span>
            <span className="text-amber-400">★</span>
            <span className="text-xs text-slate-500">
              ({m.rating_count ?? 0})
            </span>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-3 border-b font-semibold">Recent orders</div>
        <table className="table">
          <thead><tr><th>Order</th><th>Customer</th><th>Status</th><th>Total</th><th>Created</th></tr></thead>
          <tbody>
            {data.recent_orders.map((o: any) => (
              <tr key={o.id}>
                <td className="font-mono text-xs">{o.order_number}</td>
                <td>{o.customer?.name}</td>
                <td><StatusBadge status={o.status} /></td>
                <td>{fmtMoney(o.total)}</td>
                <td className="text-xs text-slate-500">{fmtDate(o.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {m.is_active && (
        <button className="btn-danger" onClick={() => {
          const r = promptReason('Reason for suspending merchant:');
          if (r) suspend.mutate(r);
        }}>Suspend merchant</button>
      )}
    </div>
  );
}