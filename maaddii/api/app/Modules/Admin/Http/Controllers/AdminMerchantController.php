<?php

namespace App\Modules\Admin\Http\Controllers;

use App\Modules\Admin\Services\AdminActionLogger;
use App\Modules\Merchants\Models\Merchant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;

class AdminMerchantController extends Controller
{
    public function index(Request $request)
    {
        $q = Merchant::query()->with('owner:id,name,phone');

        if ($status = $request->query('status')) {
            $status === 'active'
                ? $q->where('is_active', true)
                : $q->where('is_active', false);
        }
        if ($z = $request->query('zone_id')) {
            $q->where('zone_id', $z);
        }
        if ($search = $request->query('search')) {
            $q->where('name', 'ilike', "%{$search}%");
        }

        return $q->orderByDesc('created_at')->paginate(25)->withQueryString();
    }

    public function pending()
    {
        return Merchant::where(function ($q) {
                $q->where('is_active', false)->orWhereNull('license_number');
            })
            ->with('owner:id,name,phone,email')
            ->orderBy('created_at')
            ->get();
    }

    public function show(Merchant $merchant): JsonResponse
    {
        $merchant->load(['owner:id,name,phone', 'menuCategories.items']);

        $recentOrders = $merchant->orders()
            ->orderByDesc('created_at')
            ->limit(20)
            ->with('customer:id,name,phone')
            ->get();

        $stats = [
            'orders_30d' => $merchant->orders()
                ->where('created_at', '>=', now()->subDays(30))
                ->count(),
            'gmv_30d'    => (float) $merchant->orders()
                ->where('created_at', '>=', now()->subDays(30))
                ->sum('total'),
        ];

        return response()->json([
            'merchant'      => $merchant,
            'recent_orders' => $recentOrders,
            'stats'         => $stats,
        ]);
    }

    public function approve(
        Request $request,
        Merchant $merchant,
        AdminActionLogger $logger,
    ): JsonResponse {
        $before = ['is_active' => $merchant->is_active];
        $merchant->update(['is_active' => true]);

        $logger->log(
            $request,
            'merchant.approve',
            'merchant',
            $merchant->id,
            'Merchant approved by admin',
            $before,
            ['is_active' => true]
        );

        return response()->json([
            'message'  => 'Merchant approved.',
            'merchant' => $merchant->fresh(),
        ]);
    }

    public function suspend(
        Request $request,
        Merchant $merchant,
        AdminActionLogger $logger,
    ): JsonResponse {
        $data = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:500'],
        ]);

        $before = [
            'is_active' => $merchant->is_active,
            'is_open'   => $merchant->is_open,
        ];
        $merchant->update(['is_active' => false, 'is_open' => false]);

        $logger->log(
            $request,
            'merchant.suspend',
            'merchant',
            $merchant->id,
            $data['reason'],
            $before,
            ['is_active' => false, 'is_open' => false]
        );

        return response()->json(['message' => 'Merchant suspended.']);
    }

    public function update(
        Request $request,
        Merchant $merchant,
        AdminActionLogger $logger,
    ): JsonResponse {
        $data = $request->validate([
            'commission_rate'  => ['sometimes', 'numeric', 'min:0', 'max:50'],
            'min_order_amount' => ['sometimes', 'numeric', 'min:0'],
            'avg_prep_minutes' => ['sometimes', 'integer', 'min:5', 'max:180'],
            'zone_id'          => ['sometimes', 'exists:zones,id'],
            'reason'           => ['sometimes', 'string', 'min:5', 'max:500'],
        ]);

        $reason = $data['reason'] ?? 'Merchant updated by admin';
        unset($data['reason']);

        $before = $merchant->only(array_keys($data));
        $merchant->update($data);

        $logger->log(
            $request,
            'merchant.update',
            'merchant',
            $merchant->id,
            $reason,
            $before,
            $merchant->fresh()->only(array_keys($data))
        );

        return response()->json($merchant->fresh());
    }
}