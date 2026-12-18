import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { Spinner, EmptyState, Pagination } from '../components/ui';
import { useToast } from '../contexts/ToastContext';
import { fmtDate, promptReason } from '../lib/utils';

type Paginated<T> = { data: T[]; current_page: number; last_page: number };
type Merchant = {
  id: number; name: string; commission_rate: string; is_active: boolean; created_at: string;
  license_number?: string | null;
  owner?: { name: string; phone: string };
};

export default function MerchantsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const pending = useQuery({
    queryKey: ['admin-merchants-pending'],
    queryFn: () => api.get<Merchant[]>('/admin/merchants/pending').then((r) => r.data),
  });

  const list = useQuery({
    queryKey: ['admin-merchants', { search, page }],
    queryFn: () => api.get<Paginated<Merchant>>('/admin/merchants', { params: { search, page } }).then((r) => r.data),
  });

  const approve = useMutation({
    mutationFn: (id: number) => api.post(`/admin/merchants/${id}/approve`),
    onSuccess: () => {
      toast.push('success', 'Merchant approved.');
      qc.invalidateQueries({ queryKey: ['admin-merchants'] });
      qc.invalidateQueries({ queryKey: ['admin-merchants-pending'] });
    },
  });

  const suspend = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      api.post(`/admin/merchants/${id}/suspend`, { reason }),
    onSuccess: () => {
      toast.push('success', 'Merchant suspended.');
      qc.invalidateQueries({ queryKey: ['admin-merchants'] });
    },
    onError: (e: any) => toast.push('error', e.response?.data?.message ?? 'Failed.'),
  });

  return (
    <div className="p-6 space-y-8">
      <section>
        <h1 className="text-2xl font-bold text-ink mb-2">Pending approvals</h1>
        {pending.isLoading && <Spinner />}
        {pending.data && pending.data.length === 0 && (
          <p className="text-sm text-slate-500">No merchants awaiting approval.</p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {pending.data?.map((m) => (
            <div key={m.id} className="card p-4">
              <div className="font-semibold">{m.name}</div>
              <div className="text-sm text-slate-500">Owner: {m.owner?.name} · {m.owner?.phone}</div>
              <div className="text-xs text-slate-500 mt-1">
                License: {m.license_number ?? <span className="text-red-600">missing</span>}
              </div>
              <button className="btn-primary mt-3" disabled={approve.isPending}
                onClick={() => approve.mutate(m.id)}>Approve</button>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h1 className="text-2xl font-bold text-ink mb-2">All merchants</h1>
        <input className="input w-72 mb-4" placeholder="Search…" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} />

        {list.isLoading && <Spinner />}
        {list.data && list.data.data.length === 0 && <EmptyState title="No merchants found" />}

        {list.data && list.data.data.length > 0 && (
          <>
            <div className="card overflow-hidden">
              <table className="table">
                <thead><tr><th>Name</th><th>Owner</th><th>Commission</th><th>Status</th><th>Created</th><th></th></tr></thead>
                <tbody>
                  {list.data.data.map((m) => (
                    <tr key={m.id}>
                      <td><Link to={`/merchants/${m.id}`} className="text-brand hover:underline">{m.name}</Link></td>
                      <td>{m.owner?.name}<div className="text-xs text-slate-500">{m.owner?.phone}</div></td>
                      <td>{m.commission_rate}%</td>
                      <td>
                        <span className={`badge ${m.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                          {m.is_active ? 'active' : 'suspended'}
                        </span>
                      </td>
                      <td className="text-xs text-slate-500">{fmtDate(m.created_at)}</td>
                      <td>
                        <button className="text-red-600 text-sm hover:underline"
                          onClick={() => {
                            const r = promptReason('Reason for suspending merchant:');
                            if (r) suspend.mutate({ id: m.id, reason: r });
                          }}>Suspend</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={list.data.current_page} lastPage={list.data.last_page}
              onPrev={() => setPage((p) => Math.max(1, p - 1))}
              onNext={() => setPage((p) => p + 1)} />
          </>
        )}
      </section>
    </div>
  );
}