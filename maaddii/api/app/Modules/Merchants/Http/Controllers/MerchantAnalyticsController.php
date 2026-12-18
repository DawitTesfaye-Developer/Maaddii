<?php

namespace App\Modules\Merchants\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class MerchantAnalyticsController extends Controller
{
    private function merchant(Request $request)
    {
        $m = $request->user()->merchant;
        if (!$m) abort(403, 'No merchant account.');
        return $m;
    }

    private function resolveRange(Request $request): array
    {
        $range = $request->query('range', '7d');
        [$days, $label] = match ($range) {
            '30d'   => [30, 'last 30 days'],
            '90d'   => [90, 'last 90 days'],
            'all'   => [3650, 'all time'],
            default => [7,  'last 7 days'],
        };

        $end       = now()->endOfDay();
        $start     = now()->subDays($days)->startOfDay();
        $prevEnd   = $start->copy()->subSecond();
        $prevStart = $prevEnd->copy()->subDays($days)->startOfDay();

        return [$start, $end, $prevStart, $prevEnd, $label];
    }

    public function overview(Request $request)
    {
        $merchant = $this->merchant($request);
        [$start, $end, $prevStart, $prevEnd] = $this->resolveRange($request);

        $current  = $this->rangeStats($merchant->id, $start, $end);
        $previous = $this->rangeStats($merchant->id, $prevStart, $prevEnd);

        return response()->json([
            'revenue'         => $current['revenue'],
            'revenue_delta'   => $this->pctChange($current['revenue'], $previous['revenue']),
            'orders'          => $current['orders'],
            'orders_delta'    => $this->pctChange($current['orders'], $previous['orders']),
            'avg_order'       => $current['avg_order'],
            'avg_order_delta' => $this->pctChange($current['avg_order'], $previous['avg_order']),
            'rating_avg'      => (float) $merchant->rating_avg,
            'rating_count'    => (int) $merchant->rating_count,
        ]);
    }

    public function revenue(Request $request)
    {
        $merchant = $this->merchant($request);
        [$start, $end] = $this->resolveRange($request);

        $rows = DB::table('orders')
            ->where('merchant_id', $merchant->id)
            ->whereIn('status', ['delivered', 'completed'])
            ->whereBetween('created_at', [$start, $end])
            ->selectRaw('DATE(created_at) AS day')
            ->selectRaw('COUNT(*) AS orders')
            ->selectRaw('SUM(total) AS revenue')
            ->groupBy('day')
            ->orderBy('day')
            ->get()
            ->keyBy('day');

        $days = [];
        $cursor = $start->copy();
        while ($cursor->lte($end)) {
            $key = $cursor->toDateString();
            $days[] = [
                'day'     => $key,
                'orders'  => (int) ($rows[$key]->orders ?? 0),
                'revenue' => (float) ($rows[$key]->revenue ?? 0),
            ];
            $cursor->addDay();
        }

        return response()->json(['daily' => $days]);
    }

    public function topItems(Request $request)
    {
        $merchant = $this->merchant($request);
        [$start, $end] = $this->resolveRange($request);

        $rows = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.merchant_id', $merchant->id)
            ->whereIn('orders.status', ['delivered', 'completed'])
            ->whereBetween('orders.created_at', [$start, $end])
            ->select('order_items.name_snapshot AS name')
            ->selectRaw('SUM(order_items.quantity) AS qty')
            ->selectRaw('SUM(order_items.line_total) AS revenue')
            ->groupBy('order_items.name_snapshot')
            ->orderByDesc('qty')
            ->limit(10)
            ->get();

        return response()->json(['items' => $rows]);
    }

    public function peakHours(Request $request)
    {
        $merchant = $this->merchant($request);
        [$start, $end] = $this->resolveRange($request);

        $rows = DB::table('orders')
            ->where('merchant_id', $merchant->id)
            ->whereIn('status', ['delivered', 'completed'])
            ->whereBetween('created_at', [$start, $end])
            ->selectRaw('EXTRACT(HOUR FROM created_at)::int AS hour')
            ->selectRaw('COUNT(*) AS orders')
            ->groupBy('hour')
            ->orderBy('hour')
            ->get()
            ->keyBy('hour');

        $hours = [];
        for ($h = 0; $h < 24; $h++) {
            $hours[] = [
                'hour'   => $h,
                'label'  => sprintf('%02d:00', $h),
                'orders' => (int) ($rows[$h]->orders ?? 0),
            ];
        }

        return response()->json(['hours' => $hours]);
    }

    public function customers(Request $request)
    {
        $merchant = $this->merchant($request);
        [$start, $end] = $this->resolveRange($request);

        $unique = DB::table('orders')
            ->where('merchant_id', $merchant->id)
            ->whereIn('status', ['delivered', 'completed'])
            ->whereBetween('created_at', [$start, $end])
            ->distinct('customer_id')
            ->count('customer_id');

        $repeat = DB::table('orders')
            ->where('merchant_id', $merchant->id)
            ->whereIn('status', ['delivered', 'completed'])
            ->whereBetween('created_at', [$start, $end])
            ->selectRaw('customer_id, COUNT(*) AS c')
            ->groupBy('customer_id')
            ->havingRaw('COUNT(*) > 1')
            ->get()
            ->count();

        return response()->json([
            'unique_customers' => $unique,
            'repeat_customers' => $repeat,
            'new_customers'    => max(0, $unique - $repeat),
            'repeat_rate'      => $unique > 0 ? round(($repeat / $unique) * 100, 1) : 0,
        ]);
    }

    private function rangeStats(int $merchantId, Carbon $start, Carbon $end): array
    {
        $row = DB::table('orders')
            ->where('merchant_id', $merchantId)
            ->whereIn('status', ['delivered', 'completed'])
            ->whereBetween('created_at', [$start, $end])
            ->selectRaw('COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue')
            ->first();

        $orders  = (int) ($row->orders ?? 0);
        $revenue = (float) ($row->revenue ?? 0);

        return [
            'orders'    => $orders,
            'revenue'   => round($revenue, 2),
            'avg_order' => $orders > 0 ? round($revenue / $orders, 2) : 0.0,
        ];
    }

    private function pctChange(float $current, float $previous): ?float
    {
        if ($previous == 0) return $current > 0 ? 100.0 : null;
        return round((($current - $previous) / $previous) * 100, 1);
    }
}
