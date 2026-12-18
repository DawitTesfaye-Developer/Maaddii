import { useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Spinner, ErrorState } from '../components/ui';

const toast = {
  push: (_type: string, _message: string) => {},
};

type MenuItem = {
  id: number;
  name: string;
  description: string | null;
  price: string;
  image_url: string | null;
  is_available: boolean;
  sort_order: number;
};

type MenuCategory = {
  id: number;
  name: string;
  sort_order: number;
  items: MenuItem[];
};

export default function MenuEditorPage() {
  const qc = useQueryClient();
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [newItemForCategory, setNewItemForCategory] = useState<number | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['merchant-menu-editor'],
    queryFn: () => api.get('/merchant/storefront').then((r) => r.data),
    retry: 1,
  });

  const createCategory = useMutation({
    mutationFn: (name: string) => api.post('/merchant/menu/categories', { name }),
    onSuccess: () => {
      toast.push('success', 'Category created.');
      setNewCategoryName('');
      qc.invalidateQueries({ queryKey: ['merchant-menu-editor'] });
      qc.invalidateQueries({ queryKey: ['merchant-storefront'] });
    },
    onError: (e: any) => toast.push('error', e.response?.data?.message ?? 'Failed'),
  });

  const deleteCategory = useMutation({
    mutationFn: (id: number) => api.delete(`/merchant/menu/categories/${id}`),
    onSuccess: () => {
      toast.push('success', 'Category deleted.');
      qc.invalidateQueries({ queryKey: ['merchant-menu-editor'] });
      qc.invalidateQueries({ queryKey: ['merchant-storefront'] });
    },
    onError: (e: any) => toast.push('error', e.response?.data?.message ?? 'Failed'),
  });

  // Helper to refresh data globally
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['merchant-menu-editor'] });
    qc.invalidateQueries({ queryKey: ['merchant-storefront'] });
  };

  // Helper for when modal closes
  const onSaved = () => {
    setEditingItem(null);
    setNewItemForCategory(null);
    refresh();
  };

  if (isLoading) return <div className="p-6"><Spinner /></div>;

  if (isError || !data) {
    const err: any = error;
    return (
      <div className="p-6 max-w-lg">
        <ErrorState
          message={err?.response?.data?.message ?? err?.message ?? 'Could not load menu.'}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-ink">Menu Builder</h1>
          <p className="text-slate-500 mt-1">Manage your categories, items, and pricing.</p>
        </div>
      </div>

      {/* Add Category Input */}
      <div className="bg-white p-2 rounded-2xl shadow-soft border border-slate-100 flex gap-2 max-w-xl">
        <input
          className="flex-1 bg-transparent border-none focus:ring-0 text-sm px-4 py-2 placeholder:text-slate-400"
          placeholder="New category name (e.g. Breakfast)"
          value={newCategoryName}
          onChange={(e) => setNewCategoryName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && newCategoryName.trim()) createCategory.mutate(newCategoryName.trim()); }}
        />
        <button
          className="btn-primary py-2 px-6 shadow-brand/20"
          disabled={!newCategoryName.trim() || createCategory.isPending}
          onClick={() => createCategory.mutate(newCategoryName.trim())}
        >
          Add Category
        </button>
      </div>

      {/* Empty State */}
      {data.menu.length === 0 && (
        <div className="card p-12 text-center border-dashed border-2 border-slate-200 bg-slate-50/50">
          <div className="text-4xl mb-4">📝</div>
          <h3 className="text-lg font-bold text-ink mb-1">Your menu is empty</h3>
          <p className="text-slate-500">Create your first category above to start adding items.</p>
        </div>
      )}

      {/* Categories List */}
      <div className="space-y-6">
        {data.menu.map((cat: MenuCategory) => (
          <div key={cat.id} className="card overflow-hidden">
            {/* Category Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-slate-50/50 border-b border-slate-100">
              <h2 className="text-lg font-extrabold text-ink flex items-center gap-2">
                {cat.name}
                <span className="badge bg-white text-slate-500 border border-slate-200">{cat.items.length} items</span>
              </h2>
              <div className="flex gap-2">
                <button className="btn-ghost py-1.5 px-4 text-xs" onClick={() => setNewItemForCategory(cat.id)}>+ Add Item</button>
                <button 
                  className="text-red-500 hover:text-red-700 text-xs font-semibold px-2" 
                  onClick={() => {
                    if (confirm(`Delete category "${cat.name}"?`)) deleteCategory.mutate(cat.id);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>

            {/* Items List */}
            {cat.items.length === 0 ? (
              <div className="p-8 text-center text-sm font-medium text-slate-400">No items in this category.</div>
            ) : (
              <ul className="divide-y divide-slate-50">
                {cat.items.map((item: any) => (
                  <MenuItemRow key={item.id} item={item} onEdit={() => setEditingItem(item)} refresh={refresh} />
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      
      {/* Modals */}
      {editingItem && (
        <ItemFormModal initial={editingItem} onClose={() => setEditingItem(null)} onSaved={onSaved} />
      )}
      {newItemForCategory !== null && (
        <ItemFormModal categoryId={newItemForCategory} onClose={() => setNewItemForCategory(null)} onSaved={onSaved} />
      )}
    </div>
  );
}

// ─── COMPONENTS ───────────────────────────────────────────────────────────

function MenuItemRow({ item, onEdit, refresh }: { item: MenuItem; onEdit: () => void; refresh: () => void; }) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleAvail = useMutation({
    mutationFn: () => api.patch(`/merchant/menu/items/${item.id}`, { is_available: !item.is_available }),
    onSuccess: refresh,
    onError: (e: any) => console.error(e.response?.data?.message ?? 'Failed'),
  });

  const deleteItem = useMutation({
    mutationFn: () => api.delete(`/merchant/menu/items/${item.id}`),
    onSuccess: () => { console.log('Item deleted.'); refresh(); },
    onError: (e: any) => console.error(e.response?.data?.message ?? 'Failed'),
  });

  const uploadImage = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('image', file);
      return api.post(`/merchant/menu/items/${item.id}/image`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    onSuccess: () => { console.log('Image updated.'); refresh(); },
    onError: (e: any) => console.error(e.response?.data?.message ?? 'Upload failed'),
  });

  return (
    <li className="flex items-center gap-6 px-6 py-4 hover:bg-slate-50/50 transition-colors group">
      {/* Image Upload Container */}
      <div className="w-16 h-16 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200 relative">
        {item.image_url ? (
          <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-300 text-2xl">🍽</div>
        )}
        <button 
          className="absolute inset-0 bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] font-bold uppercase tracking-wider"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadImage.isPending}
        >
          {uploadImage.isPending ? '...' : 'Upload'}
        </button>
        <input 
          ref={fileInputRef} 
          type="file" 
          className="hidden" 
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) uploadImage.mutate(f);
            e.target.value = '';
          }} 
        />
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <div className="font-bold text-ink">{item.name}</div>
        {item.description && <div className="text-xs text-slate-500 truncate mt-0.5">{item.description}</div>}
        <div className="text-sm font-extrabold text-brand mt-1">{Number(item.price).toFixed(0)} ETB</div>
      </div>

      {/* Toggle & Actions */}
      <div className="flex items-center gap-4 shrink-0">
        <div className="flex flex-col items-center gap-1">
          <button
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${item.is_available ? 'bg-emerald-500' : 'bg-slate-200'}`}
            onClick={() => toggleAvail.mutate()}
            disabled={toggleAvail.isPending}
          >
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${item.is_available ? 'translate-x-6' : 'translate-x-1'}`} />
          </button>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            {item.is_available ? 'In Stock' : 'Out'}
          </span>
        </div>

        <div className="h-8 w-px bg-slate-200 mx-1"></div>

        <div className="flex gap-2">
          <button className="btn-ghost py-1.5 px-3 text-xs" onClick={onEdit}>Edit</button>
          <button 
            className="text-red-500 hover:text-red-700 p-2 font-bold text-sm" 
            onClick={() => { if (confirm(`Delete "${item.name}"?`)) deleteItem.mutate(); }}
          >
            ✕
          </button>
        </div>
      </div>
    </li>
  );
}

function ItemFormModal({ initial, categoryId, onClose, onSaved }: { initial?: MenuItem; categoryId?: number; onClose: () => void; onSaved: () => void; }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [price, setPrice] = useState(String(initial?.price ?? ''));
  const [isAvailable, setIsAvailable] = useState(initial?.is_available ?? true);
  const editing = !!initial;

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        price: Number(price),
        is_available: isAvailable,
      };
      if (editing) {
        return api.patch(`/merchant/menu/items/${initial!.id}`, payload);
      }
      return api.post(`/merchant/menu/categories/${categoryId}/items`, payload);
    },
    onSuccess: () => { onSaved(); },
    onError: (e: any) => console.error(e.response?.data?.message ?? 'Failed'),
  });

  const valid = name.trim().length > 0 && Number(price) > 0;

  return (
    <div className="fixed inset-0 bg-ink/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-3xl shadow-float w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xl font-extrabold text-ink">{editing ? 'Edit Item' : 'New Item'}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 w-8 h-8 rounded-full flex items-center justify-center transition-colors">✕</button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Item Name</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Doro Wat" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Description</label>
            <textarea className="input" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Slow-cooked chicken stew with injera" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Price (ETB)</label>
            <input className="input" type="number" min="1" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>

          <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 cursor-pointer">
            <input 
              type="checkbox" 
              checked={isAvailable} 
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="w-5 h-5 text-brand rounded focus:ring-brand border-slate-300"
            />
            <div>
              <div className="text-sm font-semibold text-ink">Available for ordering</div>
              <div className="text-xs text-slate-500">Customers can see and buy this item.</div>
            </div>
          </label>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 rounded-b-3xl flex justify-end gap-3">
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={!valid || save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? 'Saving…' : editing ? 'Save Changes' : 'Create Item'}
          </button>
        </div>
      </div>
    </div>
  );
}