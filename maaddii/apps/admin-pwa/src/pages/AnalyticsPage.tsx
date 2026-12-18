import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid,
} from 'recharts';
import { format, subDays } from 'date-fns';
import { Spinner } from '../components/ui';

export default function AnalyticsPage() {
  const [from, setFrom] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));

  const zone = useQuery({
    queryKey: ['ana-zone', from],
    queryFn: () => api.get('/admin/analytics/orders-by-zone', { params: { from } }).then((r) => r.data),
  });
  const del = useQuery({
    queryKey: ['ana-del', from],
    queryFn: () => api.get('/admin/analytics/delivery-times', { params: { from } }).then((r) => r.data),
  });
  const canc = useQuery({
    queryKey: ['ana-canc', from],
    queryFn: () => api.get('/admin/analytics/cancellation-rate', { params: { from } }).then((r) => r.data),
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink">Analytics</h1>
        <input type="date" className="input w-40" value={from} onChange={(e) => setFrom(e.target.value)} />
      </div>

      <div className="card p-5">
        <h2 className="font-semibold mb-3">Orders by zone</h2>
        {zone.isLoading ? <Spinner /> : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={zone.data ?? []}>
              <XAxis dataKey="zone" tick={{ fontSize: 11 }} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="orders" fill="#c8392b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="card p-5">
        <h2 className="font-semibold mb-3">Average delivery time (minutes)</h2>
        {del.isLoading ? <Spinner /> : (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={del.data ?? []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" tickFormatter={(v) => format(new Date(v), 'MMM d')} tick={{ fontSize: 11 }} />
              <YAxis />
              <Tooltip labelFormatter={(v) => format(new Date(v), 'MMM d, yyyy')} />
              <Line dataKey="avg_minutes" stroke="#0891b2" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="card p-5">
        <h2 className="font-semibold mb-3">Cancellation rate (%)</h2>
        {canc.isLoading ? <Spinner /> : (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={canc.data ?? []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" tickFormatter={(v) => format(new Date(v), 'MMM d')} tick={{ fontSize: 11 }} />
              <YAxis />
              <Tooltip labelFormatter={(v) => format(new Date(v), 'MMM d, yyyy')} />
              <Line dataKey="rate_pct" stroke="#dc2626" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}