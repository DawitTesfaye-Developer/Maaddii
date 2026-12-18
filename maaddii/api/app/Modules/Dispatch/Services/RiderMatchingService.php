<?php
namespace App\Modules\Dispatch\Services;

use App\Modules\Dispatch\Events\OrderAssignedToRider;
use App\Modules\Orders\Models\Order;
use App\Modules\Riders\Models\Rider;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;

class RiderMatchingService
{
    public function findNearest(float $lat, float $lng): ?Rider
    {
        foreach ([3.0, 5.0] as $radius) {
            $candidates = Redis::georadius('riders:available', $lng, $lat, $radius, 'km',
                ['WITHDIST', 'ASC', 'COUNT' => 10]);
            if (!empty($candidates)) {
                $ids = array_map(fn ($c) => $c[0], $candidates);
                $rider = Rider::whereIn('id', $ids)
                    ->where('is_available', true)->where('is_approved', true)
                    ->withCount(['activeOrders as load'])
                    ->orderBy('load')->first();
                if ($rider) return $rider;
            }
        }
        return null;
    }

    /**
     * Assign the nearest available rider to an order and broadcast the offer.
     * Returns the assigned rider, or null if no riders are available.
     */
    public function assign(Order $order): ?Rider
    {
        $coords = DB::selectOne(
            'SELECT ST_Y(location::geometry) AS lat, ST_X(location::geometry) AS lng
             FROM merchants WHERE id = ?',
            [$order->merchant_id]
        );
        if (!$coords) return null;

        $rider = $this->findNearest((float) $coords->lat, (float) $coords->lng);
        if (!$rider) return null;

        $order->update(['rider_id' => $rider->id]);

        $order->statusEvents()->create([
            'from_status' => $order->status,
            'to_status'   => $order->status,
            'actor_type'  => 'system',
            'metadata'    => [
                'event'    => 'rider_offered',
                'rider_id' => $rider->id,
            ],
        ]);

        broadcast(new OrderAssignedToRider($order->fresh(['merchant', 'customer']), $rider))->toOthers();

        if ($rider->user) {
    app(\App\Modules\Notifications\Services\PushNotificationService::class)->sendToUser(
        $rider->user,
        '🛵 New delivery available',
        "{$order->merchant->name} → {$order->delivery_address_snapshot['landmark']} · {$order->delivery_fee} ETB",
        [
            'type'     => 'order_assigned',
            'order_id' => $order->id,
        ]
    );
        }
        return $rider;
    }
}