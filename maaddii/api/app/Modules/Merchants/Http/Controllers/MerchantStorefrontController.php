<?php
namespace App\Modules\Merchants\Http\Controllers;

use App\Modules\Merchants\Models\MenuCategory;
use App\Modules\Merchants\Models\MenuItem;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;

class MerchantStorefrontController extends Controller
{
    private function merchant(Request $request)
    {
        $m = $request->user()->merchant;
        if (!$m) abort(403, 'No merchant account.');
        return $m;
    }

    public function show(Request $request)
    {
        $merchant = $this->merchant($request);

        return response()->json([
            'merchant' => $merchant->only(['id', 'name', 'is_open', 'is_active', 'avg_prep_minutes', 'min_order_amount', 'commission_rate']),
            'menu' => MenuCategory::where('merchant_id', $merchant->id)
                ->with(['items' => fn ($q) => $q->orderBy('sort_order')])
                ->orderBy('sort_order')
                ->get(),
        ]);
    }

    public function toggleOpen(Request $request)
    {
        $merchant = $this->merchant($request);
        $data = $request->validate(['is_open' => ['required', 'boolean']]);

        if ($data['is_open'] && !$merchant->is_active) {
            abort(422, 'Merchant is suspended by admin — cannot open.');
        }

        $merchant->update(['is_open' => $data['is_open']]);

        return response()->json(['is_open' => $merchant->is_open]);
    }

    public function updateItem(Request $request, MenuItem $item)
    {
        $merchant = $this->merchant($request);

        // Ownership check via category
        $category = MenuCategory::find($item->menu_category_id);
        if (!$category || $category->merchant_id !== $merchant->id) abort(403);

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'price' => ['sometimes', 'numeric', 'min:1', 'max:99999'],
            'is_available' => ['sometimes', 'boolean'],
        ]);

        $item->update($data);

        return response()->json(['item' => $item->fresh()]);
    }

    public function payouts(Request $request)
    {
        $merchant = $this->merchant($request);

        $rows = DB::table('orders')
            ->where('merchant_id', $merchant->id)
            ->whereIn('status', ['delivered', 'completed'])
            ->where('payment_status', 'success')
            ->where('created_at', '>=', now()->subDays(30))
            ->selectRaw('DATE(created_at) as day')
            ->selectRaw('COUNT(*) as orders')
            ->selectRaw('SUM(total) as gross')
            ->groupBy('day')
            ->orderByDesc('day')
            ->get();

        $totals = [
            'orders_30d' => $rows->sum('orders'),
            'gross_30d' => round((float) $rows->sum('gross'), 2),
            'commission_30d' => round((float) $rows->sum('gross') * ($merchant->commission_rate / 100), 2),
            'net_30d' => round((float) $rows->sum('gross') * (1 - $merchant->commission_rate / 100), 2),
        ];

        return response()->json(['daily' => $rows, 'totals' => $totals]);
    }
}