import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Spinner } from '../components/ui';
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell,
} from 'recharts';
import { format } from 'date-fns';

type Range = '7d' | '30d' | '90d';

const RANGES: { key: Range; label: string }[] = [
  { key: '7d',  label: '7 days' },
  { key: '30d', label: '30 days' },
  { key: '90d', label: '90 days' },
];

export default function AnalyticsPage() {
  const [range, setRange] = useState<Range>('7d');

  const overview = useQuery({
    queryKey: ['m-analytics-overview', range],
    queryFn: () => api.get('/merchant/analytics/overview', { params: { range } }).then((r) => r.data),
  });

  const revenue = useQuery({
    queryKey: ['m-analytics-revenue', range],
    queryFn: () => api.get('/merchant/analytics/revenue', { params: { range } }).then((r) => r.data),
  });

  const topItems = useQuery({
    queryKey: ['m-analytics-top-items', range],
    queryFn: () => api.get('/merchant/analytics/top-items', { params: { range } }).then((r) => r.data),
  });

  const peakHours = useQuery({
    queryKey: ['m-analytics-peak', range],
    queryFn: () => api.get('/merchant/analytics/peak-hours', { params: { range } }).then((r) => r.data),
  });

  const customers = useQuery({
    queryKey: ['m-analytics-customers', range],
    queryFn: () => api.get('/merchant/analytics/customers', { params: { range } }).then((r) => r.data),
  });

  if (overview.isLoading) return <div className="p-8"><Spinner /></div>;

  const maxPeak = Math.max(1, ...(peakHours.data?.hours?.map((h: any) => h.orders) ?? [1]));

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header + Range Selector */}
      <div className="flex flex-wrap justify-between items-end gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-ink">Analytics</h1>
          <p className="text-slate-500 mt-1">Understand how your business is performing.</p>
        </div>
        <div className="flex gap-2 bg-white p-1.5 rounded-2xl shadow-soft border border-slate-100">
          {RANGES.map((r) => (
            <button
              key={r.key}
              className={`px-4 py-2 text-sm font-semibold rounded-xl transition-all ${
                range === r.key ? 'bg-brand text-white shadow-md shadow-brand/30' : 'text-slate-600 hover:bg-slate-100'
              }`}
              onClick={() => setRange(r.key)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      {overview.data && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Revenue"
            value={`${overview.data.revenue.toLocaleString()} ETB`}
            delta={overview.data.revenue_delta}
            icon="💰"
          />
          <KpiCard
            label="Orders"
            value={overview.data.orders.toLocaleString()}
            delta={overview.data.orders_delta}
            icon="🧾"
          />
          <KpiCard
            label="Avg. Order"
            value={`${overview.data.avg_order.toLocaleString()} ETB`}
            delta={overview.data.avg_order_delta}
            icon="📊"
          />
          <KpiCard
            label="Rating"
            value={`⭐ ${Number(overview.data.rating_avg).toFixed(1)}`}
            hint={`${overview.data.rating_count} reviews`}
            icon="⭐"
            accent="text-amber-500"
          />
        </div>
      )}

      {/* Revenue Chart */}
      <div className="card p-6">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-lg font-extrabold text-ink">Revenue Trend</h2>
            <p className="text-sm text-slate-500">Daily revenue across the selected period.</p>
          </div>
        </div>
        {revenue.isLoading ? <Spinner /> : (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={revenue.data?.daily ?? []}>
              <defs>
                <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E53E3E" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#E53E3E" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis
                dataKey="day"
                tickFormatter={(v) => format(new Date(v), 'MMM d')}
                tick={{ fontSize: 11, fill: '#94A3B8' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#94A3B8' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,0.1)' }}
                labelFormatter={(v) => format(new Date(v), 'EEEE, MMMM d')}
                formatter={(value: any) => [`${Number(value).toLocaleString()} ETB`, 'Revenue']}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#E53E3E"
                strokeWidth={3}
                fill="url(#revenueGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Two-Column: Top Items + Customers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Items */}
        <div className="card p-6 lg:col-span-2">
          <div className="mb-6">
            <h2 className="text-lg font-extrabold text-ink">Top Selling Items</h2>
            <p className="text-sm text-slate-500">Your best performers by quantity.</p>
          </div>
          {topItems.isLoading ? <Spinner /> : (
            topItems.data?.items?.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-sm">
                No sales in this period yet.
              </div>
            ) : (
              <ul className="space-y-3">
                {topItems.data.items.map((item: any, i: number) => {
                  const maxQty = Math.max(...topItems.data.items.map((t: any) => t.qty));
                  const pct = (item.qty / maxQty) * 100;
                  return (
                    <li key={i}>
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="font-semibold text-sm text-ink truncate">{item.name}</span>
                        <span className="text-xs font-bold text-slate-500 ml-2 whitespace-nowrap">
                          {item.qty} sold · {Number(item.revenue).toLocaleString()} ETB
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-brand to-brand-hover rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )
          )}
        </div>

        {/* Customers */}
        <div className="card p-6">
          <div className="mb-6">
            <h2 className="text-lg font-extrabold text-ink">Customers</h2>
            <p className="text-sm text-slate-500">Who is ordering from you.</p>
          </div>
          {customers.isLoading ? <Spinner /> : customers.data && (
            <div className="space-y-4">
              <div className="text-center py-4">
                <div className="text-4xl font-extrabold text-ink">{customers.data.unique_customers}</div>
                <div className="text-sm text-slate-500 mt-1">Unique customers</div>
              </div>
              <div className="border-t border-slate-100 pt-4 space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-600">🆕 New</span>
                  <span className="font-bold text-ink">{customers.data.new_customers}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-600">🔁 Repeat</span>
                  <span className="font-bold text-ink">{customers.data.repeat_customers}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-600">Repeat rate</span>
                  <span className="font-bold text-emerald-600">{customers.data.repeat_rate}%</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Peak Hours */}
      <div className="card p-6">
        <div className="mb-6">
          <h2 className="text-lg font-extrabold text-ink">Peak Hours</h2>
          <p className="text-sm text-slate-500">When your customers order the most.</p>
        </div>
        {peakHours.isLoading ? <Spinner /> : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={peakHours.data?.hours ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: '#94A3B8' }}
                interval={2}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#94A3B8' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,0.1)' }}
                labelFormatter={(v) => `At ${v}`}
                formatter={(value: any) => [`${value} orders`, 'Orders']}
              />
              <Bar dataKey="orders" radius={[6, 6, 0, 0]}>
                {(peakHours.data?.hours ?? []).map((entry: any, i: number) => (
                  <Cell
                    key={i}
                    fill={entry.orders === maxPeak && entry.orders > 0 ? '#E53E3E' : '#FECACA'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

function KpiCard({ label, value, delta, hint, icon, accent = 'text-ink' }: any) {
  const isPositive = delta != null && delta >= 0;
  return (
    <div className="card p-5 hover:shadow-float transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-xl border border-slate-100">
          {icon}
        </div>
        {delta != null && (
          <span className={`badge ${isPositive ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
            {isPositive ? '↑' : '↓'} {Math.abs(delta)}%
          </span>
        )}
      </div>
      <div className="text-xs font-bold text-slate-500 uppercase tracking-wide">{label}</div>
      <div className={`text-2xl font-extrabold ${accent} mt-1`}>{value}</div>
      {hint && <div className="text-xs text-slate-400 mt-1">{hint}</div>}
    </div>
  );
}