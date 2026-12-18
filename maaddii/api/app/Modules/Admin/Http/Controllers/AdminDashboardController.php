<?php

namespace App\Modules\Admin\Http\Controllers;

use App\Modules\Merchants\Models\Merchant;
use App\Modules\Orders\Models\Order;
use App\Modules\Riders\Models\Rider;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;

class AdminDashboardController extends Controller
{
    public function kpis(Request $request): JsonResponse
    {
        $today     = now()->startOfDay();
        $yesterday = now()->subDay()->startOfDay();

        $t = $this->windowStats($today);
        $y = $this->windowStats($yesterday, $today);

        return response()->json([
            'orders_today'         => $t['orders'],
            'orders_delta_pct'     => $this->pct($t['orders'], $y['orders']),
            'gmv_today'            => round($t['gmv'], 2),
            'gmv_delta_pct'        => $this->pct($t['gmv'], $y['gmv']),
            'avg_delivery_minutes' => round($t['avgMinutes'], 1),
            'cancellation_rate'    => $t['orders'] > 0
                ? round(($t['cancelled'] / $t['orders']) * 100, 2)
                : 0,
            'active_riders'        => Rider::where('is_available', true)->count(),
            'online_merchants'     => Merchant::where('is_open', true)
                ->where('is_active', true)->count(),
            'unassigned_orders'    => Order::whereNull('rider_id')
                ->whereIn('status', ['confirmed', 'preparing', 'ready_for_pickup'])
                ->count(),
            'generated_at'         => now()->toIso8601String(),
        ]);
    }

    public function live(Request $request): JsonResponse
    {
        $activeStatuses = ['confirmed', 'preparing', 'ready_for_pickup', 'rider_assigned', 'picked_up'];

        $orders = DB::table('orders')
            ->join('merchants', 'orders.merchant_id', '=', 'merchants.id')
            ->whereIn('orders.status', $activeStatuses)
            ->whereNotNull('merchants.location')
            ->select([
                'orders.id',
                'orders.order_number',
                'orders.status',
                'orders.merchant_id',
                'orders.rider_id',
                'orders.zone_id',
                'merchants.name as merchant_name',
                DB::raw('ST_Y(merchants.location::geometry) as lat'),
                DB::raw('ST_X(merchants.location::geometry) as lng'),
            ])
            ->limit(300)
            ->get();

        $riders = DB::table('riders')
            ->join('users', 'riders.user_id', '=', 'users.id')
            ->where('riders.is_available', true)
            ->whereNotNull('riders.current_location')
            ->select([
                'riders.id',
                'users.name',
                'users.phone',
                'riders.rating',
                'riders.vehicle_type',
                DB::raw('ST_Y(riders.current_location::geometry) as lat'),
                DB::raw('ST_X(riders.current_location::geometry) as lng'),
            ])
            ->limit(400)
            ->get();

        $merchants = DB::table('merchants')
            ->where('is_open', true)
            ->where('is_active', true)
            ->whereNotNull('location')
            ->select([
                'id',
                'name',
                DB::raw('ST_Y(location::geometry) as lat'),
                DB::raw('ST_X(location::geometry) as lng'),
            ])
            ->limit(400)
            ->get();

        return response()->json([
            'orders'           => $orders,
            'riders'           => $riders,
            'merchants'        => $merchants,
            'unassigned_count' => Order::whereNull('rider_id')
                ->whereIn('status', ['confirmed', 'preparing', 'ready_for_pickup'])
                ->count(),
            'generated_at'     => now()->toIso8601String(),
        ]);
    }

    private function windowStats($from, $to = null): array
    {
        $q = Order::where('created_at', '>=', $from);
        if ($to) {
            $q->where('created_at', '<', $to);
        }

        $orders     = (clone $q)->count();
        $gmv        = (float) (clone $q)->sum('total');
        $cancelled  = (clone $q)->where('status', 'cancelled')->count();
        $avgMinutes = (float) ((clone $q)->whereNotNull('delivered_at')
            ->selectRaw('AVG(EXTRACT(EPOCH FROM (delivered_at - created_at))/60) as m')
            ->value('m') ?? 0);

        return compact('orders', 'gmv', 'cancelled', 'avgMinutes');
    }

    private function pct(float $cur, float $prev): ?float
    {
        if ($prev == 0) {
            return $cur > 0 ? 100.0 : null;
        }

        return round((($cur - $prev) / $prev) * 100, 2);
    }
}