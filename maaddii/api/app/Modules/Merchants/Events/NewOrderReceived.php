<?php

namespace App\Modules\Merchants\Events;

use App\Modules\Orders\Models\Order;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;

class NewOrderReceived implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets;

    public function __construct(public Order $order) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel("merchant.{$this->order->merchant_id}")];
    }

    public function broadcastAs(): string
    {
        return 'NewOrderReceived';
    }

    public function broadcastWith(): array
    {
        return [
            'order_id'     => $this->order->id,
            'order_number' => $this->order->order_number,
            'total'        => (float) $this->order->total,
            'item_count'   => $this->order->items->sum('quantity'),
            'landmark'     => $this->order->delivery_address_snapshot['landmark'] ?? null,
            'created_at'   => $this->order->created_at->toIso8601String(),
        ];
    }
}