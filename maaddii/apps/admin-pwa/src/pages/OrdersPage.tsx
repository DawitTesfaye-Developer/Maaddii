import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { Spinner, StatusBadge } from '../components/ui';
import { ORDER_STATUSES } from '../lib/constants';
import { fmtDate, fmtMoney } from '../lib/utils';
import OrderDrawer from './OrderDrawer';

export default function OrdersPage() {
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') ?? '');
  const [status, setStatus] = useState(params.get('status') ?? '');
  const [page, setPage] = useState(1);
  const [openOrderId, setOpenOrderId] = useState<number | null>(null);
  const unassigned = params.get('unassigned');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders', { search, status, page, unassigned }],
    queryFn: () => api.get('/admin/orders', { params: { search, status, page, unassigned } }).then((r) => r.data),
  });

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-end mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-ink">Orders</h1>
          <p className="text-slate-500 mt-1">Search and manage all platform orders.</p>
        </div>
      </div>

      {/* Modern Filter Bar */}
      <div className="flex flex-wrap gap-3 mb-6 bg-white p-2 rounded-2xl shadow-soft border border-slate-100">
        <input 
          className="flex-1 min-w-[250px] bg-transparent border-none focus:ring-0 text-sm px-4 py-2 text-ink placeholder:text-slate-400" 
          placeholder="Search by order # or customer phone…"
          value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} 
        />
        <div className="h-8 w-px bg-slate-200 my-auto hidden sm:block"></div>
        <select 
          className="bg-transparent border-none focus:ring-0 text-sm font-medium text-slate-600 px-4 py-2 cursor-pointer"
          value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ').toUpperCase()}</option>)}
        </select>
      </div>

      {isLoading ? (
        <div className="p-12 flex justify-center"><Spinner /></div>
      ) : (
        <div className="card overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Order</th><th>Merchant</th><th>Customer</th><th>Status</th><th>Total</th><th>Created</th>
              </tr>
            </thead>
            <tbody>
              {data?.data.map((o: any) => (
                <tr key={o.id} className="cursor-pointer group" onClick={() => setOpenOrderId(o.id)}>
                  <td className="font-mono text-xs font-semibold text-slate-500 group-hover:text-brand transition-colors">
                    {o.order_number}
                  </td>
                  <td className="font-semibold text-ink">{o.merchant?.name}</td>
                  <td>
                    <div className="font-medium text-ink">{o.customer?.name}</div>
                    <div className="text-xs text-slate-500">{o.customer?.phone}</div>
                  </td>
                  <td><StatusBadge status={o.status} /></td>
                  <td className="font-semibold text-ink">{fmtMoney(o.total)}</td>
                  <td className="text-xs font-medium text-slate-500">{fmtDate(o.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {/* Pagination */}
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50/50">
            <div className="text-sm font-medium text-slate-500">
              Showing page {data?.current_page} of {data?.last_page}
            </div>
            <div className="flex gap-2">
              <button className="btn-ghost py-1.5 px-3 text-xs" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <button className="btn-ghost py-1.5 px-3 text-xs" disabled={page === data?.last_page} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        </div>
      )}

      {openOrderId != null && <OrderDrawer orderId={openOrderId} onClose={() => setOpenOrderId(null)} />}
    </div>
  );
}