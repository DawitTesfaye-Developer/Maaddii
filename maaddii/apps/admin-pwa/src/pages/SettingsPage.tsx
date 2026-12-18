import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Spinner } from '../components/ui';
import { useToast } from '../contexts/ToastContext';
import { promptReason } from '../lib/utils';

export default function SettingsPage() {
  const qc = useQueryClient();
  const toast = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => api.get('/admin/settings').then((r) => r.data),
  });

  const toggleZone = useMutation({
    mutationFn: ({ id, is_active, reason }: { id: number; is_active: boolean; reason: string }) =>
      api.patch(`/admin/settings/zones/${id}`, { is_active, reason }),
    onSuccess: () => {
      toast.push('success', 'Zone updated.');
      qc.invalidateQueries({ queryKey: ['admin-settings'] });
    },
    onError: (e: any) => toast.push('error', e.response?.data?.message ?? 'Failed.'),
  });

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-ink">Settings</h1>

      {isLoading && <Spinner />}

      {data && (
        <>
          <div className="card p-5">
            <h2 className="font-semibold mb-3">Platform defaults</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
              <div><div className="text-xs text-slate-500">Commission</div><div className="text-lg font-semibold">{data.defaults.commission_rate}%</div></div>
              <div><div className="text-xs text-slate-500">Delivery base</div><div className="text-lg font-semibold">{data.defaults.delivery_fee_base} ETB</div></div>
              <div><div className="text-xs text-slate-500">Per km fee</div><div className="text-lg font-semibold">{data.defaults.delivery_fee_per_km} ETB</div></div>
              <div><div className="text-xs text-slate-500">Cancel window</div><div className="text-lg font-semibold">{data.defaults.cancellation_window_minutes} min</div></div>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="px-5 py-3 border-b font-semibold">Zones</div>
            <table className="table">
              <thead>
                <tr><th>Name</th><th>Type</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {data.zones.map((z: any) => (
                  <tr key={z.id}>
                    <td>{z.name}</td>
                    <td className="capitalize text-xs">{z.type.replace('_', ' ')}</td>
                    <td>
                      <span className={`badge ${z.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                        {z.is_active ? 'active' : 'disabled'}
                      </span>
                    </td>
                    <td>
                      <button
                        className={z.is_active ? 'text-red-600 text-sm hover:underline' : 'text-emerald-600 text-sm hover:underline'}
                        onClick={() => {
                          const reason = promptReason(`Reason to ${z.is_active ? 'disable' : 'enable'} ${z.name}:`);
                          if (reason) toggleZone.mutate({ id: z.id, is_active: !z.is_active, reason });
                        }}
                      >
                        {z.is_active ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}