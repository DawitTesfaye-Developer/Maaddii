import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Spinner } from '../components/ui';
import { format } from 'date-fns';

export default function PayoutsPage() {
  const summary = useQuery({
    queryKey: ['merchant-payout-summary'],
    queryFn: () => api.get('/merchant/payouts/summary').then((r) => r.data),
    refetchInterval: 60_000,
  });

  const ledger = useQuery({
    queryKey: ['merchant-ledger'],
    queryFn: () => api.get('/merchant/payouts/ledger').then((r) => r.data),
  });

  const payouts = useQuery({
    queryKey: ['merchant-payouts'],
    queryFn: () => api.get('/merchant/payouts').then((r) => r.data),
  });

  return (
    <div className="p-6 space-y-6">
      <div className="card p-6">
        <div className="text-xs text-slate-500 uppercase">Pending balance</div>
        <div className="text-4xl font-bold text-ink mt-1">
          {(summary.data?.pending_balance ?? 0).toLocaleString()} ETB
        </div>
        <div className="text-sm text-slate-500 mt-2">
          {summary.data?.pending_entries ?? 0} unpaid order{(summary.data?.pending_entries ?? 0) === 1 ? '' : 's'}
          {' '}· commission {summary.data?.commission_rate ?? 0}%
        </div>
        {summary.data?.last_payout && (
          <div className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-600">
            Last payout: <span className="font-medium">{summary.data.last_payout.payout_number}</span>{' '}
            · {Number(summary.data.last_payout.net_amount).toLocaleString()} ETB
            {' '}· {format(new Date(summary.data.last_payout.paid_at), 'MMM d, yyyy')}
          </div>
        )}
      </div>

      <div className="card">
        <div className="px-5 py-3 border-b font-semibold">Payout history</div>
        {payouts.isLoading && <div className="p-5"><Spinner /></div>}
        {payouts.data?.data?.length === 0 && (
          <div className="p-5 text-sm text-slate-500">No payouts yet. Balances are paid out daily by Maaddii.</div>
        )}
        <table className="table">
          <thead>
            <tr>
              <th>Payout</th><th>Period</th><th>Net</th><th>Status</th><th>Paid</th>
            </tr>
          </thead>
          <tbody>
            {payouts.data?.data?.map((p: any) => (
              <tr key={p.id}>
                <td className="font-mono text-xs">{p.payout_number}</td>
                <td className="text-xs">
                  {format(new Date(p.period_start), 'MMM d')} – {format(new Date(p.period_end), 'MMM d')}
                </td>
                <td className="font-medium">{Number(p.net_amount).toLocaleString()} ETB</td>
                <td>
                  <span className={`badge ${
                    p.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                    p.status === 'failed' ? 'bg-red-100 text-red-700' :
                    'bg-amber-100 text-amber-700'
                  }`}>{p.status}</span>
                </td>
                <td className="text-xs text-slate-500">
                  {p.paid_at ? format(new Date(p.paid_at), 'MMM d, HH:mm') : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <div className="px-5 py-3 border-b font-semibold">Ledger</div>
        {ledger.isLoading && <div className="p-5"><Spinner /></div>}
        <table className="table">
          <thead>
            <tr><th>Date</th><th>Order</th><th>Type</th><th>Amount</th><th>Status</th></tr>
          </thead>
          <tbody>
            {ledger.data?.data?.map((e: any) => (
              <tr key={e.id}>
                <td className="text-xs text-slate-500">
                  {format(new Date(e.created_at), 'MMM d, HH:mm')}
                </td>
                <td className="font-mono text-xs">{e.order?.order_number ?? '—'}</td>
                <td className="capitalize text-xs">{e.type}</td>
                <td className={Number(e.amount) >= 0 ? 'text-emerald-600 font-medium' : 'text-red-600 font-medium'}>
                  {Number(e.amount) >= 0 ? '+' : ''}{Number(e.amount).toLocaleString()} ETB
                </td>
                <td>
                  <span className={`badge ${e.paid_at ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {e.paid_at ? 'paid' : 'pending'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}