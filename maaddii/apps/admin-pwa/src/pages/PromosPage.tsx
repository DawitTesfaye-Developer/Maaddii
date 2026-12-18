import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Spinner } from '../components/ui';
import { useToast } from '../contexts/ToastContext';
import { format } from 'date-fns';

export default function PromosPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    code: '', description: '', type: 'percentage', value: '', min_order_amount: '0', max_discount: '', usage_limit: ''
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-promos'],
    queryFn: () => api.get('/admin/promotions').then((r) => r.data),
  });

  const create = useMutation({
    mutationFn: () => api.post('/admin/promotions', {
      ...form,
      value: Number(form.value),
      min_order_amount: Number(form.min_order_amount || 0),
      max_discount: form.max_discount ? Number(form.max_discount) : null,
      usage_limit: form.usage_limit ? Number(form.usage_limit) : null,
    }),
    onSuccess: () => {
      toast.push('success', 'Promo code created.');
      setShowModal(false);
      qc.invalidateQueries({ queryKey: ['admin-promos'] });
      setForm({ code: '', description: '', type: 'percentage', value: '', min_order_amount: '0', max_discount: '', usage_limit: '' });
    },
    onError: (e: any) => toast.push('error', e.response?.data?.message ?? 'Failed'),
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) => 
      api.patch(`/admin/promotions/${id}`, { is_active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-promos'] }),
  });

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold text-ink">Promo Codes</h1>
        <button className="btn-primary" onClick={() => setShowModal(true)}>+ Create Promo</button>
      </div>

      {isLoading && <Spinner />}

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr><th>Code</th><th>Type</th><th>Min Order</th><th>Usage</th><th>Expires</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {data?.data?.map((p: any) => (
              <tr key={p.id}>
                <td className="font-mono font-bold">{p.code}</td>
                <td>{p.type === 'percentage' ? `${p.value}%` : `${p.value} ETB`}</td>
                <td>{Number(p.min_order_amount).toFixed(0)} ETB</td>
                <td>{p.usage_count} / {p.usage_limit ?? '∞'}</td>
                <td className="text-xs text-slate-500">
                  {p.expires_at ? format(new Date(p.expires_at), 'MMM d, yyyy') : 'Never'}
                </td>
                <td>
                  <span className={`badge ${p.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>
                    {p.is_active ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td>
                  <button
                    className="text-brand text-sm hover:underline"
                    onClick={() => toggleActive.mutate({ id: p.id, is_active: !p.is_active })}
                  >
                    {p.is_active ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Create Promo Code</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Code</label>
                <input className="input" placeholder="WELCOME10" value={form.code} onChange={(e) => setForm({...form, code: e.target.value.toUpperCase()})} />
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">Type</label>
                  <select className="input" value={form.type} onChange={(e) => setForm({...form, type: e.target.value})}>
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed (ETB)</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">Value</label>
                  <input className="input" type="number" value={form.value} onChange={(e) => setForm({...form, value: e.target.value})} />
                </div>
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">Min Order (ETB)</label>
                  <input className="input" type="number" value={form.min_order_amount} onChange={(e) => setForm({...form, min_order_amount: e.target.value})} />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">Max Discount</label>
                  <input className="input" type="number" placeholder="Optional" value={form.max_discount} onChange={(e) => setForm({...form, max_discount: e.target.value})} />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button className="btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={() => create.mutate()} disabled={!form.code || !form.value || create.isPending}>Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}