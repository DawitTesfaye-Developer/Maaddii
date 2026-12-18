import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Spinner } from '../components/ui';
import { useToast } from '../contexts/ToastContext';
import { fmtMoney } from '../lib/utils';
import { format } from 'date-fns';

export default function FinancePage() {
  const toast = useToast();
  const [tab, setTab] = useState<'reconciliation' | 'payouts'>('reconciliation');
  const [from, setFrom] = useState(format(new Date(Date.now() - 7 * 86400000), 'yyyy-MM-dd'));
  const [to, setTo] = useState(format(new Date(), 'yyyy-MM-dd'));

  const recon = useQuery({
    queryKey: ['admin-recon', from, to],
    queryFn: () => api.get('/admin/finance/reconciliation', { params: { from, to } }).then((r) => r.data),
    enabled: tab === 'reconciliation',
  });

  const payouts = useQuery({
    queryKey: ['admin-payouts', from, to],
    queryFn: () => api.get('/admin/finance/payouts', { params: { from, to } }).then((r) => r.data),
    enabled: tab === 'payouts',
  });

  const generate = useMutation({
    mutationFn: () => api.post('/admin/finance/payouts/generate', { from, to }),
    onSuccess: (r: any) => toast.push('success', `Batch ${r.data.batch_id} queued.`),
    onError: (e: any) => toast.push('error', e.response?.data?.message ?? 'Failed.'),
  });

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-ink mb-4">Finance</h1>

      <div className="flex flex-wrap gap-2 mb-4">
        <input type="date" className="input w-40" value={from} onChange={(e) => setFrom(e.target.value)} />
        <input type="date" className="input w-40" value={to} onChange={(e) => setTo(e.target.value)} />
        <button className={tab === 'reconciliation' ? 'btn-primary' : 'btn-ghost'} onClick={() => setTab('reconciliation')}>
          Reconciliation
        </button>
        <button className={tab === 'payouts' ? 'btn-primary' : 'btn-ghost'} onClick={() => setTab('payouts')}>
          Merchant payouts
        </button>
      </div>

      {tab === 'reconciliation' && (
        <div className="card p-5">
          {recon.isLoading && <Spinner />}
          {recon.data && (
            <>
              <div className="mb-4">
                <div className="text-xs uppercase text-slate-500">Cash outstanding</div>
                <div className="text-2xl font-bold text-ink">{fmtMoney(recon.data.cash_outstanding)}</div>
              </div>
              <table className="table">
                <thead><tr><th>Gateway</th><th>Status</th><th>Count</th><th>Amount</th></tr></thead>
                <tbody>
                  {Object.entries(recon.data.by_gateway ?? {}).flatMap(([gateway, rows]: any) =>
                    Object.entries(rows).map(([status, row]: any) => (
                      <tr key={`${gateway}-${status}`}>
                        <td className="capitalize">{gateway}</td>
                        <td><span className="badge bg-slate-100 text-slate-700">{status}</span></td>
                        <td>{row.count}</td>
                        <td>{fmtMoney(row.total)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </>
          )}
        </div>
      )}

      {tab === 'payouts' && (
        <div className="card p-5">
          {payouts.isLoading && <Spinner />}
          {payouts.data && (
            <>
              <div className="flex justify-between items-center mb-3">
                <div className="text-sm text-slate-600">{payouts.data.payouts.length} merchants with payouts</div>
                <button className="btn-primary" disabled={generate.isPending} onClick={() => generate.mutate()}>
                  {generate.isPending ? 'Queueing…' : 'Generate payout batch'}
                </button>
              </div>
              <table className="table">
                <thead>
                  <tr><th>Merchant</th><th>Orders</th><th>Gross</th><th>Commission</th><th>Net payout</th></tr>
                </thead>
                <tbody>
                  {payouts.data.payouts.map((p: any) => (
                    <tr key={p.id}>
                      <td>{p.name}</td>
                      <td>{p.order_count}</td>
                      <td>{fmtMoney(p.gross)}</td>
                      <td>{fmtMoney(p.commission)} ({p.commission_rate}%)</td>
                      <td className="font-semibold">{fmtMoney(p.net_payout)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      )}
    </div>
  );
}