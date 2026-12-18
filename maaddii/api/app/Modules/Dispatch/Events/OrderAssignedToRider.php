<?php
namespace App\Modules\Dispatch\Events;

use App\Modules\Orders\Models\Order;
use App\Modules\Riders\Models\Rider;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;

class OrderAssignedToRider implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets;

    public function __construct(public Order $order, public Rider $rider) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel("rider.{$this->rider->id}")];
    }

    public function broadcastAs(): string { return 'OrderAssignedToRider'; }

    public function broadcastWith(): array
    {
        return [
            'order_id'      => $this->order->id,
            'order_number'  => $this->order->order_number,
            'total'         => (float) $this->order->total,
            'delivery_fee'  => (float) $this->order->delivery_fee,
            'merchant'      => [
                'id'    => $this->order->merchant_id,
                'name'  => $this->order->merchant->name,
                'phone' => $this->order->merchant->phone,
            ],
            'customer'      => [
                'name'  => $this->order->customer->name,
                'phone' => $this->order->customer->phone,
            ],
            'delivery_address' => $this->order->delivery_address_snapshot,
            'expires_in_seconds' => 30,
        ];
    }
}