import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Spinner } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { format } from 'date-fns';

export default function ReviewsPage() {
  const { merchant } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['merchant-reviews', merchant?.id],
    queryFn: () => api.get(`/merchants/${merchant!.id}/reviews`).then((r) => r.data),
    enabled: !!merchant?.id,
  });

  if (isLoading) return <div className="p-6"><Spinner /></div>;

  return (
    <div className="p-6 space-y-6">
      <div className="card p-6 flex items-center gap-6">
        <div>
          <div className="text-xs text-slate-500 uppercase">Average rating</div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-4xl font-bold text-ink">
              {data?.rating_avg?.toFixed(1) ?? '5.0'}
            </span>
            <span className="text-slate-500">/ 5.0</span>
          </div>
          <div className="text-sm text-slate-500 mt-1">
            {data?.rating_count ?? 0} review{(data?.rating_count ?? 0) === 1 ? '' : 's'}
          </div>
        </div>
        <div className="flex gap-1 ml-4">
          {[1, 2, 3, 4, 5].map((n) => (
            <span key={n}
              className={`text-3xl ${n <= Math.round(data?.rating_avg ?? 5) ? 'text-amber-400' : 'text-slate-200'}`}>
              ★
            </span>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="px-5 py-3 border-b font-semibold">Recent reviews</div>
        {data?.reviews?.data?.length === 0 && (
          <div className="p-5 text-sm text-slate-500">No reviews yet.</div>
        )}
        <ul className="divide-y divide-slate-100">
          {data?.reviews?.data?.map((r: any) => (
            <li key={r.id} className="p-5">
              <div className="flex items-center justify-between">
                <div className="font-medium">{r.rater?.name ?? 'Customer'}</div>
                <div className="text-amber-400">
                  {Array.from({ length: r.stars }).map((_, i) => (
                    <span key={i}>★</span>
                  ))}
                  {Array.from({ length: 5 - r.stars }).map((_, i) => (
                    <span key={`off-${i}`} className="text-slate-200">★</span>
                  ))}
                </div>
              </div>
              {r.comment && <p className="text-sm text-slate-600 mt-2">{r.comment}</p>}
              <p className="text-xs text-slate-400 mt-2">
                {format(new Date(r.created_at), 'MMM d, yyyy')}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}