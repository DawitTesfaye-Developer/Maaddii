import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { Spinner, EmptyState, Pagination } from '../components/ui';
import { useToast } from '../contexts/ToastContext';
import { fmtDate, promptReason } from '../lib/utils';

type Paginated<T> = { data: T[]; current_page: number; last_page: number };
type Rider = {
  id: number; is_approved: boolean; is_available: boolean; vehicle_type: string;
  employment_type: string; rating: string; created_at: string;
  user?: { name: string; phone: string };
};

export default function RidersPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const pending = useQuery({
    queryKey: ['admin-riders-pending'],
    queryFn: () => api.get<Rider[]>('/admin/riders/pending').then((r) => r.data),
  });

  const list = useQuery({
    queryKey: ['admin-riders', { search, page }],
    queryFn: () => api.get<Paginated<Rider>>('/admin/riders', { params: { search, page } }).then((r) => r.data),
  });

  const approve = useMutation({
    mutationFn: (id: number) => api.post(`/admin/riders/${id}/approve`),
    onSuccess: () => {
      toast.push('success', 'Rider approved.');
      qc.invalidateQueries({ queryKey: ['admin-riders'] });
      qc.invalidateQueries({ queryKey: ['admin-riders-pending'] });
    },
  });

  const suspend = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      api.post(`/admin/riders/${id}/suspend`, { reason }),
    onSuccess: () => {
      toast.push('success', 'Rider suspended.');
      qc.invalidateQueries({ queryKey: ['admin-riders'] });
    },
  });

  return (
    <div className="p-6 space-y-8">
      <section>
        <h1 className="text-2xl font-bold text-ink mb-2">Pending rider approvals</h1>
        {pending.isLoading && <Spinner />}
        {pending.data && pending.data.length === 0 && (
          <p className="text-sm text-slate-500">No riders awaiting approval.</p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {pending.data?.map((r) => (
            <div key={r.id} className="card p-4">
              <div className="font-semibold">{r.user?.name}</div>
              <div className="text-sm text-slate-500">{r.user?.phone}</div>
              <div className="text-xs text-slate-500 mt-1">Vehicle: {r.vehicle_type} · {r.employment_type}</div>
              <button className="btn-primary mt-3" disabled={approve.isPending}
                onClick={() => approve.mutate(r.id)}>Approve rider</button>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h1 className="text-2xl font-bold text-ink mb-2">All riders</h1>
        <input className="input w-72 mb-4" placeholder="Search by name or phone…" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} />

        {list.isLoading && <Spinner />}
        {list.data && list.data.data.length === 0 && <EmptyState title="No riders found" />}

        {list.data && list.data.data.length > 0 && (
          <>
            <div className="card overflow-hidden">
              <table className="table">
                <thead>
                  <tr><th>Name</th><th>Phone</th><th>Vehicle</th><th>Rating</th><th>Status</th><th>Created</th><th></th></tr>
                </thead>
                <tbody>
                  {list.data.data.map((r) => (
                    <tr key={r.id}>
                      <td><Link to={`/riders/${r.id}`} className="text-brand hover:underline">{r.user?.name}</Link></td>
                      <td className="text-xs font-mono">{r.user?.phone}</td>
                      <td>{r.vehicle_type}</td>
                      <td>⭐ {r.rating}</td>
                      <td>
                        <span className={`badge ${r.is_approved ? (r.is_available ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700') : 'bg-red-100 text-red-700'}`}>
                          {r.is_approved ? (r.is_available ? 'online' : 'offline') : 'suspended'}
                        </span>
                      </td>
                      <td className="text-xs text-slate-500">{fmtDate(r.created_at)}</td>
                      <td>
                        <button className="text-red-600 text-sm hover:underline"
                          onClick={() => {
                            const reason = promptReason('Reason for suspending rider:');
                            if (reason) suspend.mutate({ id: r.id, reason });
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