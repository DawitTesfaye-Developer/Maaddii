import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { format } from 'date-fns';
import { clsx } from 'clsx';

export default function HistoryPage() {
  const { data: history } = useQuery({
    queryKey: ['merchant-history'],
    queryFn: () => api.get('/merchant/orders/history').then((r) => r.data),
  });

  const { data: payouts } = useQuery({
    queryKey: ['merchant-payouts'],
    queryFn: () => api.get('/merchant/payouts').then((r) => r.data),
  });

  return (
    <div className="p-6 space-y-6">
      {payouts && (
        <div className="card p-5">
          <h2 className="font-bold mb-3">Payouts (last 30 days)</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Stat label="Orders" value={payouts.totals.orders_30d} />
            <Stat label="Gross" value={`${payouts.totals.gross_30d.toLocaleString()} ETB`} />
            <Stat label="Commission" value={`${payouts.totals.commission_30d.toLocaleString()} ETB`} />
            <Stat label="Net payout" value={`${payouts.totals.net_30d.toLocaleString()} ETB`} highlight />
          </div>
        </div>
      )}

      <div className="card">
        <div className="px-5 py-3 border-b font-semibold">Order history</div>
        {!history && <div className="p-5 text-slate-500">Loading…</div>}
        {history && history.data.length === 0 && (
          <div className="p-5 text-sm text-slate-500">No completed orders yet.</div>
        )}
        {history && history.data.length > 0 && (
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-2 text-left">Order</th>
                <th className="px-4 py-2 text-left">Customer</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2 text-right">Total</th>
                <th className="px-4 py-2 text-left">Date</th>
              </tr>
            </thead>
            <tbody>
              {history.data.map((o: any) => (
                <tr key={o.id} className="border-b last:border-0">
                  <td className="px-4 py-2 font-mono text-xs">{o.order_number}</td>
                  <td className="px-4 py-2">{o.customer?.name}</td>
                  <td className="px-4 py-2">
                    <span className={clsx('badge',
                      o.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700')}>
                      {o.status}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right">{Number(o.total).toLocaleString()} ETB</td>
                  <td className="px-4 py-2 text-xs text-slate-500">{format(new Date(o.created_at), 'MMM d, HH:mm')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: any; highlight?: boolean }) {
  return (
    <div>
      <div className="text-xs text-slate-500">{label}</div>
      <div className={clsx('text-lg font-bold mt-1', highlight ? 'text-brand' : 'text-ink')}>{value}</div>
    </div>
  );
}