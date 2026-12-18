import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { api } from '../lib/api';
import { echo } from '../lib/echo';
import { Spinner, ErrorState } from '../components/ui';
import { ADDIS_CENTER, STATUS_MARKER_COLORS } from '../lib/constants';

type Snapshot = {
  orders: Array<{ id: number; order_number: string; status: string; merchant_name: string; lat: number | null; lng: number | null }>;
  riders: Array<{ id: number; name: string; phone: string; rating: string; vehicle_type: string; lat: number | null; lng: number | null }>;
  merchants: Array<{ id: number; name: string; lat: number | null; lng: number | null }>;
  unassigned_count: number;
  generated_at: string;
};

export default function LiveOpsPage() {
  const qc = useQueryClient();
  const [auto, setAuto] = useState(true);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-live'],
    queryFn: () => api.get<Snapshot>('/admin/dashboard/live').then((r) => r.data),
    refetchInterval: auto ? 10_000 : false,
  });

  useEffect(() => {
    const ch = echo.private('admin.live');
    ch.listen('.OrderStatusChanged', () => qc.invalidateQueries({ queryKey: ['admin-live'] }));
    return () => { echo.leave('admin.live'); };
  }, [qc]);

  if (isLoading) return <div className="p-6"><Spinner /></div>;
  if (isError || !data) return <div className="p-6"><ErrorState message="Failed to load live snapshot." onRetry={refetch} /></div>;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Live Operations</h1>
          <p className="text-sm text-slate-500">
            {data.orders.length} active orders · {data.riders.length} riders ·{' '}
            <span className={data.unassigned_count > 0 ? 'text-red-600 font-semibold' : ''}>
              {data.unassigned_count} unassigned
            </span>
          </p>
        </div>
        <label className="text-sm flex items-center gap-2">
          <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
          Auto-refresh
        </label>
      </div>

      <div className="card overflow-hidden" style={{ height: 'calc(100vh - 180px)' }}>
        <MapContainer center={ADDIS_CENTER} zoom={12} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="© OpenStreetMap contributors"
          />

          {data.merchants.map((m) =>
            m.lat != null && m.lng != null ? (
              <CircleMarker key={`m-${m.id}`} center={[m.lat, m.lng]} radius={4}
                pathOptions={{ color: '#94a3b8', fillOpacity: 0.6 }}>
                <Tooltip>{m.name}</Tooltip>
              </CircleMarker>
            ) : null
          )}

          {data.riders.map((r) =>
            r.lat != null && r.lng != null ? (
              <CircleMarker key={`r-${r.id}`} center={[r.lat, r.lng]} radius={6}
                pathOptions={{ color: '#10b981', fillOpacity: 0.9 }}>
                <Popup>
                  <strong>{r.name}</strong><br />
                  {r.phone}<br />
                  {r.vehicle_type} · ⭐ {r.rating}
                </Popup>
              </CircleMarker>
            ) : null
          )}

          {data.orders.map((o) =>
            o.lat != null && o.lng != null ? (
              <CircleMarker key={`o-${o.id}`} center={[o.lat, o.lng]} radius={8}
                pathOptions={{ color: STATUS_MARKER_COLORS[o.status] ?? '#334155', fillOpacity: 0.85 }}>
                <Popup>
                  <strong>#{o.order_number}</strong><br />
                  {o.merchant_name}<br />
                  Status: {o.status}
                </Popup>
              </CircleMarker>
            ) : null
          )}
        </MapContainer>
      </div>
    </div>
  );
}