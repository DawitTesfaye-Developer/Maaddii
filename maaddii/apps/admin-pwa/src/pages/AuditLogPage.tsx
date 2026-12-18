import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Spinner, EmptyState, Pagination } from '../components/ui';
import { fmtDate } from '../lib/utils';

type Paginated<T> = { data: T[]; current_page: number; last_page: number; total: number };

export default function AuditLogPage() {
  const [action, setAction] = useState('');
  const [target, setTarget] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-audit', { action, target, page }],
    queryFn: () =>
      api.get<Paginated<any>>('/admin/audit', {
        params: { action, target_type: target, page },
      }).then((r) => r.data),
  });

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-ink mb-4">Audit Log</h1>

      <div className="flex flex-wrap gap-2 mb-4">
        <input
          className="input w-56"
          placeholder="Action prefix (e.g. order.)"
          value={action}
          onChange={(e) => { setAction(e.target.value); setPage(1); }}
        />
        <select
          className="input w-40"
          value={target}
          onChange={(e) => { setTarget(e.target.value); setPage(1); }}
        >
          <option value="">All targets</option>
          <option value="order">Orders</option>
          <option value="merchant">Merchants</option>
          <option value="rider">Riders</option>
          <option value="payment">Payments</option>
          <option value="zone">Zones</option>
        </select>
      </div>

      {isLoading && <Spinner />}
      {data && data.data.length === 0 && <EmptyState title="No audit entries match your filters" />}

      {data && data.data.length > 0 && (
        <>
          <div className="card overflow-hidden">
            <table className="table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Target</th>
                  <th>Reason</th>
                  <th>IP</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((row: any) => (
                  <tr key={row.id}>
                    <td className="text-xs text-slate-500">{fmtDate(row.created_at)}</td>
                    <td>{row.actor?.name}<div className="text-xs text-slate-500">{row.actor?.phone}</div></td>
                    <td className="font-mono text-xs">{row.action}</td>
                    <td className="text-xs">
                      {row.target_type}#{row.target_id}
                    </td>
                    <td className="text-xs text-slate-600 max-w-xs truncate" title={row.reason ?? ''}>
                      {row.reason ?? '—'}
                    </td>
                    <td className="text-xs text-slate-400">{row.ip ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.current_page} lastPage={data.last_page}
            onPrev={() => setPage((p) => Math.max(1, p - 1))}
            onNext={() => setPage((p) => p + 1)} />
        </>
      )}
    </div>
  );
}