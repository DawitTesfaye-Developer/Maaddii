import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Spinner, ErrorState } from '../components/ui';

type Health = {
  database: { ok: boolean; ms?: number; error?: string };
  redis: { ok: boolean; ms?: number; error?: string };
  queue: { ok: boolean; pending?: number; failed?: number; error?: string };
  riders_available_in_redis: number;
  app: { env: string; php: string; laravel: string; time: string };
};

function StatusDot({ ok }: { ok: boolean }) {
  return <span className={`inline-block w-2.5 h-2.5 rounded-full ${ok ? 'bg-emerald-500' : 'bg-red-500'}`} />;
}

export default function HealthPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-health'],
    queryFn: () => api.get<Health>('/admin/health').then((r) => r.data),
    refetchInterval: 10_000,
  });

  if (isLoading) return <div className="p-6"><Spinner /></div>;
  if (isError || !data) return <div className="p-6"><ErrorState message="Health check failed." onRetry={refetch} /></div>;

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-ink">System Health</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div className="font-semibold">Database (PostgreSQL)</div>
            <StatusDot ok={data.database.ok} />
          </div>
          {data.database.ok
            ? <div className="text-sm text-slate-500 mt-1">{data.database.ms} ms</div>
            : <div className="text-sm text-red-600 mt-1">{data.database.error}</div>}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div className="font-semibold">Redis</div>
            <StatusDot ok={data.redis.ok} />
          </div>
          {data.redis.ok
            ? <div className="text-sm text-slate-500 mt-1">{data.redis.ms} ms</div>
            : <div className="text-sm text-red-600 mt-1">{data.redis.error}</div>}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div className="font-semibold">Queue</div>
            <StatusDot ok={data.queue.ok} />
          </div>
          {data.queue.ok ? (
            <div className="text-sm text-slate-500 mt-1">
              {data.queue.pending} pending · {data.queue.failed} failed
            </div>
          ) : (
            <div className="text-sm text-red-600 mt-1">{data.queue.error}</div>
          )}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div className="font-semibold">Riders in dispatch cache</div>
            <span className="text-sm text-slate-500">{data.riders_available_in_redis} available</span>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <div className="font-semibold mb-3">Environment</div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <div><div className="text-xs text-slate-500">ENV</div>{data.app.env}</div>
          <div><div className="text-xs text-slate-500">PHP</div>{data.app.php}</div>
          <div><div className="text-xs text-slate-500">Laravel</div>{data.app.laravel}</div>
          <div><div className="text-xs text-slate-500">Now</div>{new Date(data.app.time).toLocaleString('en-GB')}</div>
        </div>
      </div>
    </div>
  );
}