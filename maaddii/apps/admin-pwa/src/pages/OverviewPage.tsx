import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Spinner } from '../components/ui';
import { fmtMoney, fmtNumber } from '../lib/utils';

export default function OverviewPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-kpis'],
    queryFn: () => api.get('/admin/dashboard/kpis').then((r) => r.data),
    refetchInterval: 15_000,
  });

  if (isLoading || !data) return <div className="p-8"><Spinner /></div>;

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-ink">Dashboard</h1>
          <p className="text-slate-500 mt-1">Real-time pulse of the platform.</p>
        </div>
        <div className="text-sm font-medium text-slate-400 bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-100">
          Live updates active
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KpiCard 
          title="Orders Today" 
          value={fmtNumber(data.orders_today)} 
          trend={data.orders_delta_pct} 
          icon="🧾"
        />
        <KpiCard 
          title="Gross Volume" 
          value={fmtMoney(data.gmv_today)} 
          trend={data.gmv_delta_pct} 
          icon="💰"
        />
        <KpiCard 
          title="Avg Delivery" 
          value={`${data.avg_delivery_minutes}m`} 
          icon="⏱️"
        />
        <KpiCard 
          title="Cancellations" 
          value={`${data.cancellation_rate}%`} 
          accent={data.cancellation_rate > 8 ? 'text-red-500' : 'text-ink'}
          icon="⚠️"
        />
        <KpiCard title="Active Riders" value={fmtNumber(data.active_riders)} icon="🛵" />
        <KpiCard title="Open Merchants" value={fmtNumber(data.online_merchants)} icon="🏪" />
        <div className="col-span-1 md:col-span-2">
           <KpiCard 
              title="Unassigned Orders" 
              value={fmtNumber(data.unassigned_orders)} 
              accent={data.unassigned_orders > 0 ? 'text-red-500' : 'text-emerald-500'}
              hint="Requires immediate dispatch"
              icon="🚨"
            />
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, trend, accent = 'text-ink', icon, hint }: any) {
  return (
    <div className="card p-6 flex flex-col justify-between hover:shadow-float transition-shadow duration-300">
      <div className="flex justify-between items-start mb-4">
        <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-xl border border-slate-100">
          {icon}
        </div>
        {trend != null && (
          <span className={`badge ${trend > 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
            {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div>
        <div className="text-sm font-semibold text-slate-500 mb-1">{title}</div>
        <div className={`text-3xl font-extrabold ${accent}`}>{value}</div>
        {hint && <div className="text-xs text-slate-400 mt-2">{hint}</div>}
      </div>
    </div>
  );
}