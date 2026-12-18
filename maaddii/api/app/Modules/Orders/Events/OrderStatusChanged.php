<?php

namespace App\Modules\Orders\Events;

use App\Modules\Orders\Models\Order;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;

class OrderStatusChanged implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets;

    public function __construct(
        public Order $order,
        public string $from,
        public string $to,
    ) {}

    /**
     * @return array<int, PrivateChannel>
     */
    public function broadcastOn(): array
    {
        return array_values(array_filter([
            new PrivateChannel("order.{$this->order->id}"),
            new PrivateChannel("merchant.{$this->order->merchant_id}"),
            new PrivateChannel('admin.live'),
            $this->order->rider_id
                ? new PrivateChannel("rider.{$this->order->rider_id}")
                : null,
        ]));
    }

    public function broadcastAs(): string
    {
        return 'OrderStatusChanged';
    }

    /**
     * @return array<string, mixed>
     */
    public function broadcastWith(): array
    {
        return [
            'order_id'     => $this->order->id,
            'order_number' => $this->order->order_number,
            'from'         => $this->from,
            'to'           => $this->to,
            'status'       => $this->order->status,
            'total'        => (float) $this->order->total,
            'merchant_id'  => $this->order->merchant_id,
            'rider_id'     => $this->order->rider_id,
            'customer_id'  => $this->order->customer_id,
            'updated_at'   => optional($this->order->updated_at)->toIso8601String(),
        ];
    }
}