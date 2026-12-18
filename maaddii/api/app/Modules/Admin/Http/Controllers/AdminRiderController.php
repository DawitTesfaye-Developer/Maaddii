<?php

namespace App\Modules\Admin\Http\Controllers;

use App\Modules\Admin\Services\AdminActionLogger;
use App\Modules\Riders\Models\Rider;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;

class AdminRiderController extends Controller
{
    public function index(Request $request)
    {
        $q = Rider::query()->with('user:id,name,phone');

        if ($request->query('status') === 'available') {
            $q->where('is_available', true);
        }
        if ($request->query('status') === 'suspended') {
            $q->where('is_approved', false);
        }
        if ($z = $request->query('zone_id')) {
            $q->where('zone_id', $z);
        }
        if ($search = $request->query('search')) {
            $q->whereHas('user', function ($u) use ($search) {
                $u->where('name', 'ilike', "%{$search}%")
                  ->orWhere('phone', 'ilike', "%{$search}%");
            });
        }

        return $q->orderByDesc('created_at')->paginate(25)->withQueryString();
    }

    public function pending()
    {
        return Rider::where('is_approved', false)
            ->with('user:id,name,phone')
            ->orderBy('created_at')
            ->get();
    }

    public function show(Rider $rider): JsonResponse
    {
        $rider->load('user:id,name,phone');
        $activeOrders = $rider->activeOrders()->with('merchant:id,name')->get();

        $earningsToday = (float) DB::table('orders')
            ->where('rider_id', $rider->id)
            ->whereDate('delivered_at', now()->toDateString())
            ->sum('delivery_fee');

        $earningsWeek = (float) DB::table('orders')
            ->where('rider_id', $rider->id)
            ->whereBetween('delivered_at', [now()->subDays(7), now()])
            ->sum('delivery_fee');

        $deliveriesToday = (int) DB::table('orders')
            ->where('rider_id', $rider->id)
            ->whereDate('delivered_at', now()->toDateString())
            ->count();

        return response()->json([
            'rider'         => $rider,
            'active_orders' => $activeOrders,
            'stats'         => [
                'earnings_today'   => round($earningsToday, 2),
                'earnings_week'    => round($earningsWeek, 2),
                'deliveries_today' => $deliveriesToday,
            ],
        ]);
    }

    public function approve(
        Request $request,
        Rider $rider,
        AdminActionLogger $logger,
    ): JsonResponse {
        $before = ['is_approved' => $rider->is_approved];
        $rider->update(['is_approved' => true]);

        $logger->log(
            $request,
            'rider.approve',
            'rider',
            $rider->id,
            'Rider approved by admin',
            $before,
            ['is_approved' => true]
        );

        return response()->json([
            'message' => 'Rider approved.',
            'rider'   => $rider->fresh(),
        ]);
    }

    public function suspend(
        Request $request,
        Rider $rider,
        AdminActionLogger $logger,
    ): JsonResponse {
        $data = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:500'],
        ]);

        $before = [
            'is_approved'  => $rider->is_approved,
            'is_available' => $rider->is_available,
        ];
        $rider->update(['is_approved' => false, 'is_available' => false]);

        $logger->log(
            $request,
            'rider.suspend',
            'rider',
            $rider->id,
            $data['reason'],
            $before,
            ['is_approved' => false, 'is_available' => false]
        );

        return response()->json(['message' => 'Rider suspended.']);
    }

    public function update(
        Request $request,
        Rider $rider,
        AdminActionLogger $logger,
    ): JsonResponse {
        $data = $request->validate([
            'vehicle_type'    => ['sometimes', 'in:bicycle,e_bike,motorbike'],
            'employment_type' => ['sometimes', 'in:full_time,gig'],
            'zone_id'         => ['sometimes', 'exists:zones,id'],
            'reason'          => ['sometimes', 'string', 'min:5', 'max:500'],
        ]);

        $reason = $data['reason'] ?? 'Rider updated by admin';
        unset($data['reason']);

        $before = $rider->only(array_keys($data));
        $rider->update($data);

        $logger->log(
            $request,
            'rider.update',
            'rider',
            $rider->id,
            $reason,
            $before,
            $rider->fresh()->only(array_keys($data))
        );

        return response()->json($rider->fresh());
    }
}