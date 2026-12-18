<?php
namespace App\Modules\Merchants\Http\Controllers;

use App\Modules\Merchants\Models\MenuCategory;
use App\Modules\Merchants\Models\MenuItem;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class MerchantMenuController extends Controller
{
    private function merchant(Request $request)
    {
        $m = $request->user()->merchant;
        if (!$m) abort(403, 'No merchant account.');
        if (!$m->is_active) abort(403, 'Merchant account is suspended.');
        return $m;
    }

    /** Verify the item belongs to the authenticated merchant. */
    private function ownedItem(Request $request, MenuItem $item): MenuItem
    {
        $merchant = $this->merchant($request);
        $owner = MenuCategory::find($item->menu_category_id);
        if (!$owner || $owner->merchant_id !== $merchant->id) abort(403);
        return $item;
    }

    // ── Categories ──────────────────────────────────────────────────

    public function createCategory(Request $request)
    {
        $data = $request->validate([
            'name'       => ['required', 'string', 'max:80'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);
        $merchant = $this->merchant($request);

        $sort = $data['sort_order'] ?? (int) MenuCategory::where('merchant_id', $merchant->id)->max('sort_order') + 1;

        $cat = MenuCategory::create([
            'merchant_id' => $merchant->id,
            'name'        => $data['name'],
            'sort_order'  => $sort,
        ]);

        return response()->json(['category' => $cat], 201);
    }

    public function updateCategory(Request $request, MenuCategory $category)
    {
        $merchant = $this->merchant($request);
        if ($category->merchant_id !== $merchant->id) abort(403);

        $data = $request->validate([
            'name'       => ['sometimes', 'string', 'max:80'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ]);

        $category->update($data);
        return response()->json(['category' => $category->fresh()]);
    }

    public function deleteCategory(Request $request, MenuCategory $category)
    {
        $merchant = $this->merchant($request);
        if ($category->merchant_id !== $merchant->id) abort(403);

        if ($category->items()->count() > 0) {
            abort(422, 'Cannot delete a category with items. Move or delete items first.');
        }

        $category->delete();
        return response()->json(['message' => 'Category deleted.']);
    }

    public function reorderCategories(Request $request)
    {
        $data = $request->validate([
            'order'   => ['required', 'array'],
            'order.*' => ['integer', 'exists:menu_categories,id'],
        ]);
        $merchant = $this->merchant($request);

        DB::transaction(function () use ($data, $merchant) {
            foreach ($data['order'] as $i => $id) {
                MenuCategory::where('id', $id)->where('merchant_id', $merchant->id)
                    ->update(['sort_order' => $i]);
            }
        });

        return response()->json(['ok' => true]);
    }

    // ── Items ───────────────────────────────────────────────────────

    public function createItem(Request $request, MenuCategory $category)
    {
        $merchant = $this->merchant($request);
        if ($category->merchant_id !== $merchant->id) abort(403);

        $data = $request->validate([
            'name'         => ['required', 'string', 'max:120'],
            'description'  => ['nullable', 'string', 'max:500'],
            'price'        => ['required', 'numeric', 'min:1', 'max:99999'],
            'image_url'    => ['nullable', 'url', 'max:500'],
            'is_available' => ['nullable', 'boolean'],
        ]);

        $sort = (int) MenuItem::where('menu_category_id', $category->id)->max('sort_order') + 1;

        $item = MenuItem::create([
            'menu_category_id' => $category->id,
            'name'             => $data['name'],
            'description'      => $data['description'] ?? null,
            'price'            => $data['price'],
            'image_url'        => $data['image_url'] ?? null,
            'is_available'     => $data['is_available'] ?? true,
            'sort_order'       => $sort,
        ]);

        return response()->json(['item' => $item], 201);
    }

    public function updateItem(Request $request, MenuItem $item)
    {
        $item = $this->ownedItem($request, $item);

        $data = $request->validate([
            'name'         => ['sometimes', 'string', 'max:120'],
            'description'  => ['sometimes', 'nullable', 'string', 'max:500'],
            'price'        => ['sometimes', 'numeric', 'min:1', 'max:99999'],
            'image_url'    => ['sometimes', 'nullable', 'url', 'max:500'],
            'is_available' => ['sometimes', 'boolean'],
        ]);

        $item->update($data);
        return response()->json(['item' => $item->fresh()]);
    }

    public function deleteItem(Request $request, MenuItem $item)
    {
        $item = $this->ownedItem($request, $item);

        // Remove uploaded image if we own it
        if ($item->image_url && str_contains($item->image_url, '/storage/menu-images/')) {
            $path = parse_url($item->image_url, PHP_URL_PATH);
            $relative = ltrim(str_replace('/storage/', '', $path), '/');
            Storage::disk('public')->delete($relative);
        }

        $item->delete();
        return response()->json(['message' => 'Item deleted.']);
    }

    public function reorderItems(Request $request, MenuCategory $category)
    {
        $merchant = $this->merchant($request);
        if ($category->merchant_id !== $merchant->id) abort(403);

        $data = $request->validate([
            'order'   => ['required', 'array'],
            'order.*' => ['integer', 'exists:menu_items,id'],
        ]);

        DB::transaction(function () use ($data, $category) {
            foreach ($data['order'] as $i => $id) {
                MenuItem::where('id', $id)->where('menu_category_id', $category->id)
                    ->update(['sort_order' => $i]);
            }
        });

        return response()->json(['ok' => true]);
    }

    public function uploadImage(Request $request, MenuItem $item)
    {
        $item = $this->ownedItem($request, $item);

        $request->validate([
            'image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'], // 5 MB
        ]);

        // Delete old image if it was ours
        if ($item->image_url && str_contains($item->image_url, '/storage/menu-images/')) {
            $old = ltrim(str_replace('/storage/', '', parse_url($item->image_url, PHP_URL_PATH)), '/');
            Storage::disk('public')->delete($old);
        }

        $path = $request->file('image')->store('menu-images', 'public');
        $url  = Storage::disk('public')->url($path);

        $item->update(['image_url' => $url]);

        return response()->json(['item' => $item->fresh()]);
    }
}