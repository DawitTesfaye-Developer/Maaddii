<?php
namespace App\Modules\Orders\States;

use App\Modules\Orders\Events\OrderStatusChanged;
use App\Modules\Orders\Models\Order;
use DomainException;

class OrderStateMachine
{
    private const TRANSITIONS = [
        'pending'          => ['confirmed', 'cancelled'],
        'confirmed'        => ['preparing', 'cancelled'],
        'preparing'        => ['ready_for_pickup', 'cancelled'],
        'ready_for_pickup' => ['rider_assigned', 'cancelled'],
        'rider_assigned'   => ['picked_up', 'cancelled'],
        'picked_up'        => ['delivered'],
        'delivered'        => ['completed'],
        'completed'        => [],
        'cancelled'        => [],
    ];

    public function transition(Order $order, string $to, array $meta = []): Order
    {
        $from = $order->status;
        if (!in_array($to, self::TRANSITIONS[$from] ?? [], true)) {
            throw new DomainException("Illegal transition: {$from} → {$to}");
        }
        $order->status = $to;
        if ($to === 'confirmed') $order->confirmed_at = now();
        if ($to === 'delivered') $order->delivered_at = now();
        if ($to === 'cancelled') $order->cancelled_at = now();
        $order->save();

        $order->statusEvents()->create([
            'from_status' => $from, 'to_status' => $to,
            'actor_type' => $meta['actor_type'] ?? 'system',
            'actor_id'   => $meta['actor_id'] ?? null,
            'metadata'   => $meta,
        ]);

        event(new OrderStatusChanged($order, $from, $to));

        // Record ledger entries when a digitally-paid order completes
       if ($to === 'delivered') {
         try {
           app(\App\Modules\Payments\Services\LedgerService::class)->recordOrderDelivery($order->fresh(['merchant']));
         } catch (\Throwable $e) {
           \Log::warning('ledger.record_failed', ['order_id' => $order->id, 'error' => $e->getMessage()]);
    }
}
        return $order;
    }
}