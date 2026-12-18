<?php

namespace App\Modules\Admin\Http\Controllers;

use App\Modules\Admin\Services\AdminActionLogger;
use App\Modules\Dispatch\Services\RiderMatchingService;
use App\Modules\Orders\Models\Order;
use App\Modules\Orders\States\OrderStateMachine;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;

class AdminDispatchController extends Controller
{
    public function unassigned()
    {
        return DB::table('orders')
            ->join('merchants', 'orders.merchant_id', '=', 'merchants.id')
            ->whereNull('orders.rider_id')
            ->whereIn('orders.status', ['confirmed', 'preparing', 'ready_for_pickup'])
            ->whereNotNull('merchants.location')
            ->select([
                'orders.id',
                'orders.order_number',
                'orders.status',
                'orders.created_at',
                'merchants.name as merchant_name',
                DB::raw('ST_Y(merchants.location::geometry) as lat'),
                DB::raw('ST_X(merchants.location::geometry) as lng'),
            ])
            ->orderBy('orders.created_at')
            ->get();
    }

    public function autoAssign(
        Request $request,
        Order $order,
        RiderMatchingService $matcher,
        OrderStateMachine $sm,
        AdminActionLogger $logger,
    ): JsonResponse {
        $coords = DB::selectOne(
            'SELECT ST_Y(location::geometry) AS lat, ST_X(location::geometry) AS lng
             FROM merchants WHERE id = ?',
            [$order->merchant_id]
        );

        if (! $coords || $coords->lat === null) {
            abort(422, 'Merchant location is missing.');
        }

        $rider = $matcher->findNearest((float) $coords->lat, (float) $coords->lng);

        if (! $rider) {
            return response()->json(
                ['message' => 'No riders available within 5 km.'],
                422
            );
        }

        $before = ['rider_id' => $order->rider_id, 'status' => $order->status];

        $order->update(['rider_id' => $rider->id]);
        $sm->transition($order, 'rider_assigned', [
            'actor_type' => 'admin',
            'actor_id'   => $request->user()->id,
            'mode'       => 'manual_auto_assign',
        ]);

        $logger->log(
            $request,
            'dispatch.auto_assign',
            'order',
            $order->id,
            'Admin auto-assigned from dispatch console',
            $before,
            ['rider_id' => $rider->id, 'status' => 'rider_assigned']
        );

        return response()->json($order->fresh(['rider.user:id,name,phone']));
    }
}