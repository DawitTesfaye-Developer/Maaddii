<?php

namespace App\Modules\Dispatch\Http\Controllers;

use App\Modules\Orders\Models\Order;
use App\Modules\Orders\States\OrderStateMachine;
use App\Modules\Riders\Models\Rider;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;

class RiderController extends Controller
{
    private function rider(Request $request): Rider
    {
        $r = $request->user()->rider;
        if (!$r) abort(403, 'No rider account.');
        if (!$r->is_approved) abort(403, 'Rider account not approved.');
        return $r;
    }

    public function updateLocation(Request $request)
    {
        $data = $request->validate([
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
        ]);
        $rider = $this->rider($request);

        DB::statement(
            'UPDATE riders SET current_location = ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography, last_location_at = NOW() WHERE id = ?',
            [$data['lng'], $data['lat'], $rider->id]
        );

        if ($rider->is_available) {
            Redis::geoadd('riders:available', $data['lng'], $data['lat'], $rider->id);
        }

        // Broadcast to active order's customer
        $activeOrder = Order::where('rider_id', $rider->id)
            ->whereIn('status', ['rider_assigned', 'picked_up'])
            ->first();
        if ($activeOrder) {
            broadcast(new \App\Modules\Dispatch\Events\RiderLocationUpdated(
                $activeOrder->id, (float) $data['lat'], (float) $data['lng']
            ));
        }

        return response()->json(['ok' => true]);
    }

    public function setAvailability(Request $request)
    {
        $data = $request->validate(['available' => ['required', 'boolean']]);
        $rider = $this->rider($request);

        $rider->update(['is_available' => $data['available']]);

        if ($data['available'] && $rider->current_location) {
            $coords = DB::selectOne(
                'SELECT ST_Y(current_location::geometry) AS lat, ST_X(current_location::geometry) AS lng FROM riders WHERE id = ?',
                [$rider->id]
            );
            if ($coords) {
                Redis::geoadd('riders:available', $coords->lng, $coords->lat, $rider->id);
            }
        } else {
            Redis::zrem('riders:available', $rider->id);
        }

        return response()->json(['available' => $rider->is_available]);
    }

    public function activeOrder(Request $request)
    {
        $rider = $this->rider($request);

        $order = Order::where('rider_id', $rider->id)
            ->whereIn('status', ['ready_for_pickup', 'rider_assigned', 'picked_up'])
            ->with(['merchant:id,name,phone,avg_prep_minutes', 'customer:id,name,phone', 'items'])
            ->first();

        if ($order) {
            $order->merchant->setAttribute(
                'location_json',
                DB::selectOne('SELECT ST_AsGeoJSON(location) AS gj FROM merchants WHERE id = ?', [$order->merchant_id])?->gj
            );
        }

        return response()->json(['order' => $order]);
    }

    public function acceptOrder(Request $request, Order $order, OrderStateMachine $sm)
    {
        $rider = $this->rider($request);
        if ($order->rider_id !== $rider->id) abort(403);

        if ($order->status === 'ready_for_pickup') {
            $sm->transition($order, 'rider_assigned', [
                'actor_type' => 'rider',
                'actor_id'   => $request->user()->id,
            ]);
        }

        return response()->json([
            'order' => $order->fresh(['merchant:id,name,phone', 'customer:id,name,phone']),
        ]);
    }

    public function declineOrder(Request $request, Order $order)
    {
        $rider = $this->rider($request);
        if ($order->rider_id !== $rider->id) abort(403);

        $order->update(['rider_id' => null]);
        $order->statusEvents()->create([
            'from_status' => $order->status,
            'to_status'   => $order->status,
            'actor_type'  => 'rider',
            'actor_id'    => $request->user()->id,
            'metadata'    => ['event' => 'rider_declined'],
        ]);

        app(\App\Modules\Dispatch\Services\RiderMatchingService::class)->assign($order);
        return response()->json(['ok' => true]);
    }

    public function pickedUp(Request $request, Order $order, OrderStateMachine $sm)
    {
        $rider = $this->rider($request);
        if ($order->rider_id !== $rider->id) abort(403);
        if ($order->status !== 'rider_assigned') abort(422, 'Order not in rider_assigned state.');

        $sm->transition($order, 'picked_up', [
            'actor_type' => 'rider',
            'actor_id'   => $request->user()->id,
        ]);

        return response()->json(['order' => $order->fresh()]);
    }

    public function delivered(Request $request, Order $order, OrderStateMachine $sm)
    {
        $rider = $this->rider($request);
        if ($order->rider_id !== $rider->id) abort(403);
        if ($order->status !== 'picked_up') abort(422, 'Order not picked up yet.');

        $sm->transition($order, 'delivered', [
            'actor_type' => 'rider',
            'actor_id'   => $request->user()->id,
        ]);

        $rider->update(['is_available' => true]);

        return response()->json(['order' => $order->fresh()]);
    }

    public function earningsToday(Request $request)
    {
        $rider = $this->rider($request);

        $today = (float) DB::table('orders')
            ->where('rider_id', $rider->id)
            ->whereDate('delivered_at', now()->toDateString())
            ->sum('delivery_fee');

        $week = (float) DB::table('orders')
            ->where('rider_id', $rider->id)
            ->whereBetween('delivered_at', [now()->subDays(7), now()])
            ->sum('delivery_fee');

        $countToday = DB::table('orders')
            ->where('rider_id', $rider->id)
            ->whereDate('delivered_at', now()->toDateString())
            ->count();

        return response()->json([
            'today'            => round($today, 2),
            'week'             => round($week, 2),
            'deliveries_today' => $countToday,
        ]);
    }

    public function earnings(Request $request)
    {
        $rider = $this->rider($request);

        $range = $request->query('range', '7d');
        $days  = match ($range) {
            '30d'   => 30,
            '90d'   => 90,
            default => 7,
        };
        $from = now()->subDays($days)->startOfDay();

        $daily = DB::table('orders')
            ->where('rider_id', $rider->id)
            ->whereNotNull('delivered_at')
            ->where('delivered_at', '>=', $from)
            ->selectRaw('DATE(delivered_at) AS day')
            ->selectRaw('COUNT(*) AS deliveries')
            ->selectRaw('SUM(delivery_fee) AS earnings')
            ->groupBy('day')
            ->orderBy('day')
            ->get();

        $totals = [
            'deliveries' => (int) $daily->sum('deliveries'),
            'earnings'   => round((float) $daily->sum('earnings'), 2),
        ];

        return response()->json([
            'range'  => $range,
            'daily'  => $daily,
            'totals' => $totals,
        ]);
    }

    public function history(Request $request)
    {
        $rider = $this->rider($request);

        return Order::where('rider_id', $rider->id)
            ->whereIn('status', ['delivered', 'completed', 'cancelled'])
            ->with('merchant:id,name')
            ->orderByDesc('delivered_at')
            ->paginate(20);
    }
}
