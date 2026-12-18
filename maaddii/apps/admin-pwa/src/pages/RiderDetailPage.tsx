import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Spinner, ErrorState, StatusBadge } from '../components/ui';
import { useToast } from '../contexts/ToastContext';
import { fmtMoney, promptReason } from '../lib/utils';

export default function RiderDetailPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const toast = useToast();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-rider', id],
    queryFn: () => api.get(`/admin/riders/${id}`).then((r) => r.data),
  });

  const suspend = useMutation({
    mutationFn: (reason: string) => api.post(`/admin/riders/${id}/suspend`, { reason }),
    onSuccess: () => {
      toast.push('success', 'Rider suspended.');
      qc.invalidateQueries({ queryKey: ['admin-rider', id] });
    },
  });

  if (isLoading) return <div className="p-6"><Spinner /></div>;
  if (isError || !data) return <div className="p-6"><ErrorState message="Failed to load rider." onRetry={refetch} /></div>;

  const r = data.rider;

  return (
    <div className="p-6 space-y-6">
      <div>
        <Link to="/riders" className="text-sm text-brand hover:underline">← Riders</Link>
        <h1 className="text-2xl font-bold text-ink">{r.user?.name}</h1>
        <div className="text-sm text-slate-500">
          {r.user?.phone} · {r.vehicle_type} · {r.employment_type} · ⭐ {r.rating}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="card p-4"><div className="text-xs text-slate-500">Earnings today</div><div className="text-2xl font-bold">{fmtMoney(data.stats.earnings_today)}</div></div>
        <div className="card p-4"><div className="text-xs text-slate-500">Earnings this week</div><div className="text-2xl font-bold">{fmtMoney(data.stats.earnings_week)}</div></div>
        <div className="card p-4"><div className="text-xs text-slate-500">Deliveries today</div><div className="text-2xl font-bold">{data.stats.deliveries_today}</div></div>
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-3 border-b font-semibold">Active orders ({data.active_orders.length})</div>
        {data.active_orders.length === 0 ? (
          <div className="p-5 text-sm text-slate-500">No active orders.</div>
        ) : (
          <table className="table">
            <thead><tr><th>Order</th><th>Merchant</th><th>Status</th></tr></thead>
            <tbody>
              {data.active_orders.map((o: any) => (
                <tr key={o.id}>
                  <td className="font-mono text-xs">{o.order_number}</td>
                  <td>{o.merchant?.name}</td>
                  <td><StatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {r.is_approved && (
        <button className="btn-danger" onClick={() => {
          const reason = promptReason('Reason for suspending rider:');
          if (reason) suspend.mutate(reason);
        }}>Suspend rider</button>
      )}
    </div>
  );
}