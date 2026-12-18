<?php
namespace App\Modules\Dispatch\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;

class RiderLocationUpdated implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets;

    public function __construct(
        public int $orderId,
        public float $lat,
        public float $lng,
    ) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel("order.{$this->orderId}")];
    }

    public function broadcastAs(): string
    {
        return 'RiderLocationUpdated';
    }

    public function broadcastWith(): array
    {
        return [
            'lat' => $this->lat,
            'lng' => $this->lng,
            'ts'  => now()->toIso8601String(),
        ];
    }
}