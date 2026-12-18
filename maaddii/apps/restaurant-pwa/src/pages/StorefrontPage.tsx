import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useState } from 'react';
import clsx from 'clsx';

export default function StorefrontPage() {
  const { merchant, refreshMerchant } = useAuth();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['merchant-storefront'],
    queryFn: () => api.get('/merchant/storefront').then((r) => r.data),
  });

  const toggleOpen = useMutation({
    mutationFn: (is_open: boolean) => api.patch('/merchant/storefront/status', { is_open }),
    onSuccess: async () => {
      await refreshMerchant();
      qc.invalidateQueries({ queryKey: ['merchant-storefront'] });
    },
  });

  const updateItem = useMutation({
    mutationFn: ({ id, patch }: { id: number; patch: any }) =>
      api.patch(`/merchant/menu/items/${id}`, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['merchant-storefront'] }),
  });

  if (isLoading || !data) return <div className="p-6 text-slate-500">Loading…</div>;

  return (
    <div className="p-6 space-y-6">
      <div className="card p-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-ink">{data.merchant.name}</h1>
            <p className="text-sm text-slate-500">
              Status: {data.merchant.is_open
                ? <span className="text-emerald-600 font-medium">Open</span>
                : <span className="text-red-600 font-medium">Closed</span>}
            </p>
          </div>
          <button
            className={clsx(data.merchant.is_open ? 'btn-danger' : 'btn-success')}
            disabled={toggleOpen.isPending || !merchant?.is_active}
            onClick={() => toggleOpen.mutate(!data.merchant.is_open)}
          >
            {data.merchant.is_open ? 'Close store' : 'Open store'}
          </button>
        </div>
        {!merchant?.is_active && (
          <div className="mt-3 p-3 bg-red-50 text-red-700 text-sm rounded">
            Account is suspended by admin — contact support.
          </div>
        )}
      </div>

      <div>
        <h2 className="text-lg font-bold text-ink mb-3">Menu</h2>
        {data.menu.length === 0 && <p className="text-sm text-slate-500">No menu items yet.</p>}
        <div className="space-y-4">
          {data.menu.map((cat: any) => (
            <div key={cat.id} className="card p-4">
              <h3 className="font-semibold mb-3">{cat.name}</h3>
              <div className="space-y-2">
                {cat.items.map((item: any) => (
                  <MenuItemRow key={item.id} item={item} onUpdate={updateItem.mutate} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MenuItemRow({ item, onUpdate }: { item: any; onUpdate: (v: any) => void }) {
  const [price, setPrice] = useState(String(item.price));

  return (
    <div className="flex items-center gap-3 py-2 border-b last:border-0">
      <div className="flex-1">
        <div className="font-medium text-sm">{item.name}</div>
        <div className={clsx('text-xs', item.is_available ? 'text-emerald-600' : 'text-red-600')}>
          {item.is_available ? 'Available' : 'Out of stock'}
        </div>
      </div>
      <input className="input w-24 text-right" type="number" value={price}
        onChange={(e) => setPrice(e.target.value)}
        onBlur={() => {
          const n = Number(price);
          if (n !== Number(item.price)) onUpdate({ id: item.id, patch: { price: n } });
        }} />
      <span className="text-xs text-slate-500">ETB</span>
      <button
        className={clsx('text-xs px-3 py-1 rounded', item.is_available ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700')}
        onClick={() => onUpdate({ id: item.id, patch: { is_available: !item.is_available } })}
      >
        {item.is_available ? 'Mark out' : 'Restock'}
      </button>
    </div>
  );
}