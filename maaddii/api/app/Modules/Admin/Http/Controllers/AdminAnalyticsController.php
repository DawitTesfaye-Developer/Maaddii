<?php

namespace App\Modules\Admin\Http\Controllers;

use App\Modules\Orders\Models\Order;
use App\Modules\Riders\Models\Rider;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;

class AdminAnalyticsController extends Controller
{
    public function ordersByZone(Request $request)
    {
        $from = $request->date('from') ?? now()->subDays(30)->startOfDay();

        return DB::table('orders')
            ->join('zones', 'orders.zone_id', '=', 'zones.id')
            ->where('orders.created_at', '>=', $from)
            ->selectRaw('zones.name as zone, COUNT(*) as orders, SUM(orders.total) as gmv')
            ->groupBy('zones.id', 'zones.name')
            ->orderByDesc('orders')
            ->get();
    }

    public function deliveryTimes(Request $request)
    {
        $from = $request->date('from') ?? now()->subDays(30)->startOfDay();

        return Order::whereNotNull('delivered_at')
            ->where('created_at', '>=', $from)
            ->selectRaw("DATE_TRUNC('day', created_at)::date as day")
            ->selectRaw('AVG(EXTRACT(EPOCH FROM (delivered_at - created_at))/60) as avg_minutes')
            ->selectRaw('COUNT(*) as orders')
            ->groupBy('day')
            ->orderBy('day')
            ->get();
    }

    public function cancellationRate(Request $request)
    {
        $from = $request->date('from') ?? now()->subDays(30)->startOfDay();

        return Order::where('created_at', '>=', $from)
            ->selectRaw("DATE_TRUNC('day', created_at)::date as day")
            ->selectRaw('COUNT(*) as total')
            ->selectRaw("COUNT(*) FILTER (WHERE status = 'cancelled') as cancelled")
            ->selectRaw("ROUND((COUNT(*) FILTER (WHERE status = 'cancelled')::numeric / NULLIF(COUNT(*),0) * 100), 2) as rate_pct")
            ->groupBy('day')
            ->orderBy('day')
            ->get();
    }

    public function riderUtilization()
    {
        return Rider::where('is_available', true)
            ->with('user:id,name,phone')
            ->withCount(['activeOrders as active_count'])
            ->orderByDesc('active_count')
            ->limit(50)
            ->get();
    }
}