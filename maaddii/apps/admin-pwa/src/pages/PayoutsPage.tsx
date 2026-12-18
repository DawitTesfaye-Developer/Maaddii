import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Spinner } from '../components/ui';
import { useToast } from '../contexts/ToastContext';
import { format, subDays } from 'date-fns';

export default function PayoutsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [date, setDate] = useState(format(subDays(new Date(), 1), 'yyyy-MM-dd'));

  const { data, isLoading } = useQuery({
    queryKey: ['admin-payouts', { status }],
    queryFn: () => api.get('/admin/payouts', { params: { status } }).then((r) => r.data),
  });

  const generate = useMutation({
    mutationFn: () => api.post('/admin/payouts/generate', { date, driver: 'manual' }),
    onSuccess: (r: any) => {
      toast.push('success', `Generated ${r.data.generated} payout(s) · ${r.data.total_amount} ETB`);
      qc.invalidateQueries({ queryKey: ['admin-payouts'] });
    },
    onError: (e: any) => toast.push('error', e.response?.data?.message ?? 'Failed'),
  });

  const approve = useMutation({
    mutationFn: (id: number) => api.post(`/admin/payouts/${id}/approve`),
    onSuccess: () => {
      toast.push('success', 'Payout processed.');
      qc.invalidateQueries({ queryKey: ['admin-payouts'] });
    },
    onError: (e: any) => toast.push('error', e.response?.data?.message ?? 'Failed'),
  });

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold text-ink">Payouts</h1>
        <div className="flex gap-2">
          <input type="date" className="input w-40" value={date} onChange={(e) => setDate(e.target.value)} />
          <button className="btn-primary" disabled={generate.isPending} onClick={() => generate.mutate()}>
            {generate.isPending ? 'Generating…' : 'Generate for date'}
          </button>
        </div>
      </div>

      <div className="flex gap-2 mb-4">
        {['', 'pending', 'processing', 'paid', 'failed', 'cancelled'].map((s) => (
          <button
            key={s || 'all'}
            className={status === s ? 'btn-primary' : 'btn-ghost'}
            onClick={() => setStatus(s)}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {isLoading && <Spinner />}

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Payout</th><th>Merchant</th><th>Period</th>
              <th>Net</th><th>Status</th><th>Paid</th><th></th>
            </tr>
          </thead>
          <tbody>
            {data?.data?.map((p: any) => (
              <tr key={p.id}>
                <td className="font-mono text-xs">{p.payout_number}</td>
                <td>{p.merchant?.name}</td>
                <td className="text-xs">
                  {format(new Date(p.period_start), 'MMM d')} – {format(new Date(p.period_end), 'MMM d')}
                </td>
                <td className="font-medium">{Number(p.net_amount).toLocaleString()} ETB</td>
                <td>
                  <span className={`badge ${
                    p.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                    p.status === 'failed' ? 'bg-red-100 text-red-700' :
                    p.status === 'processing' ? 'bg-blue-100 text-blue-700' :
                    'bg-amber-100 text-amber-700'
                  }`}>{p.status}</span>
                </td>
                <td className="text-xs text-slate-500">
                  {p.paid_at ? format(new Date(p.paid_at), 'MMM d, HH:mm') : '—'}
                </td>
                <td>
                  {p.status === 'pending' && (
                    <button className="text-emerald-600 text-sm hover:underline"
                      onClick={() => approve.mutate(p.id)}>
                      Approve & pay
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}