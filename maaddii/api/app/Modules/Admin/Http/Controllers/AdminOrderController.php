<?php

namespace App\Modules\Admin\Http\Controllers;

use App\Modules\Admin\Services\AdminActionLogger;
use App\Modules\Orders\Models\Order;
use App\Modules\Orders\States\OrderStateMachine;
use App\Modules\Riders\Models\Rider;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;

class AdminOrderController extends Controller
{
    public function index(Request $request)
    {
        $q = Order::query()->with([
            'merchant:id,name',
            'rider.user:id,name,phone',
            'customer:id,name,phone',
        ]);

        if ($s = $request->query('status')) {
            $q->where('status', $s);
        }
        if ($z = $request->query('zone_id')) {
            $q->where('zone_id', $z);
        }
        if ($r = $request->query('rider_id')) {
            $q->where('rider_id', $r);
        }
        if ($m = $request->query('merchant_id')) {
            $q->where('merchant_id', $m);
        }
        if ($request->query('unassigned') === '1') {
            $q->whereNull('rider_id')
              ->whereIn('status', ['confirmed', 'preparing', 'ready_for_pickup']);
        }
        if ($search = $request->query('search')) {
            $q->where(function ($w) use ($search) {
                $w->where('order_number', 'ilike', "%{$search}%")
                  ->orWhereHas('customer', fn ($c) =>
                      $c->where('phone', 'ilike', "%{$search}%")
                  );
            });
        }
        if ($from = $request->query('from')) {
            $q->where('created_at', '>=', $from);
        }
        if ($to = $request->query('to')) {
            $q->where('created_at', '<=', $to);
        }

        return $q->orderByDesc('created_at')->paginate(25)->withQueryString();
    }

    public function show(Order $order): JsonResponse
    {
        $order->load([
            'items',
            'statusEvents',
            'customer:id,name,phone',
            'merchant:id,name',
            'rider.user:id,name,phone',
        ]);

        $availableRiders = Rider::where('is_available', true)
            ->where('is_approved', true)
            ->with('user:id,name,phone')
            ->limit(20)
            ->get(['id', 'user_id', 'rating', 'vehicle_type']);

        return response()->json([
            'order'            => $order,
            'available_riders' => $availableRiders,
        ]);
    }

    public function forceStatus(
        Request $request,
        Order $order,
        OrderStateMachine $sm,
        AdminActionLogger $logger,
    ): JsonResponse {
        $data = $request->validate([
            'status' => [
                'required',
                'string',
                'in:confirmed,preparing,ready_for_pickup,rider_assigned,picked_up,delivered,completed,cancelled',
            ],
            'reason' => ['required', 'string', 'min:5', 'max:500'],
        ]);

        $before = ['status' => $order->status];

        $sm->transition($order, $data['status'], [
            'actor_type' => 'admin',
            'actor_id'   => $request->user()->id,
            'reason'     => $data['reason'],
        ]);

        $logger->log(
            $request,
            'order.force_status',
            'order',
            $order->id,
            $data['reason'],
            $before,
            ['status' => $order->fresh()->status]
        );

        return response()->json(
            $order->fresh(['items', 'merchant:id,name', 'rider.user:id,name,phone'])
        );
    }

    public function reassignRider(
        Request $request,
        Order $order,
        AdminActionLogger $logger,
    ): JsonResponse {
        $data = $request->validate([
            'rider_id' => ['required', 'exists:riders,id'],
            'reason'   => ['required', 'string', 'min:5', 'max:500'],
        ]);

        $before = ['rider_id' => $order->rider_id];
        $order->update(['rider_id' => $data['rider_id']]);

        $order->statusEvents()->create([
            'from_status' => $order->status,
            'to_status'   => $order->status,
            'actor_type'  => 'admin',
            'actor_id'    => $request->user()->id,
            'metadata'    => [
                'event'    => 'rider_reassigned',
                'rider_id' => $data['rider_id'],
                'reason'   => $data['reason'],
            ],
        ]);

        $logger->log(
            $request,
            'order.reassign_rider',
            'order',
            $order->id,
            $data['reason'],
            $before,
            ['rider_id' => $data['rider_id']]
        );

        return response()->json($order->fresh(['rider.user:id,name,phone']));
    }
}