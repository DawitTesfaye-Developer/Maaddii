<?php

namespace App\Modules\Orders\Actions;

use App\Modules\Merchants\Models\Merchant;
use App\Modules\Merchants\Models\MenuItem;
use App\Modules\Notifications\Services\PushNotificationService;
use App\Modules\Orders\Models\Order;
use App\Modules\Orders\Models\OrderItem;
use App\Modules\Orders\States\OrderStateMachine;
use DomainException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CreateOrderAction
{
    public function __construct(
        private OrderStateMachine $stateMachine,
        private PushNotificationService $push,
    ) {}

    /**
     * Create a customer order.
     *
     * @param  array $payload  Validated request payload
     * @param  int   $customerId  Authenticated customer's user_id
     * @return Order
     *
     * @throws DomainException  When merchant is closed, item unavailable, or below minimum
     */
      public function execute(array $payload, int $customerId, ?string $promoCode = null): Order    {
        return DB::transaction(function () use ($payload, $customerId, $promoCode) {
            // ── 1. Lock merchant row and confirm availability ─────────────
            $merchant = Merchant::lockForUpdate()->findOrFail($payload['merchant_id']);

            if (!$merchant->is_active) {
                throw new DomainException('Merchant is not available.');
            }
            if (!$merchant->is_open) {
                throw new DomainException('Merchant is currently closed.');
            }

            // ── 2. Validate menu items belong to this merchant ────────────
            $requestedIds = collect($payload['items'])->pluck('menu_item_id');
            $menuItems = MenuItem::whereIn('id', $requestedIds)
                ->whereIn('menu_category_id', function ($q) use ($merchant) {
                    $q->select('id')->from('menu_categories')->where('merchant_id', $merchant->id);
                })
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            if ($menuItems->count() !== count($payload['items'])) {
                throw new DomainException('One or more items do not belong to this merchant.');
            }

            // ── 3. Build line items ───────────────────────────────────────
            $lines = collect($payload['items'])->map(function ($row) use ($menuItems) {
                $item = $menuItems->get($row['menu_item_id']);
                if (!$item->is_available) {
                    throw new DomainException("Item '{$item->name}' is unavailable.");
                }
                return [
                    'menu_item_id'  => $item->id,
                    'name_snapshot' => $item->name,
                    'unit_price'    => (float) $item->price,
                    'quantity'      => (int) $row['quantity'],
                    'line_total'    => (float) $item->price * (int) $row['quantity'],
                ];
            });

            $subtotal = $lines->sum('line_total');

            if ($subtotal < (float) $merchant->min_order_amount) {
                throw new DomainException(
                    'Order below merchant minimum of ' . number_format((float) $merchant->min_order_amount, 0) . ' ETB.'
                );
            }
           
        
            // ── APPLY PROMO CODE ──
            $promotionId = null;
            $discountAmount = 0.0;

            if ($promoCode) {
                $promoService = app(\App\Modules\Promotions\Services\PromotionService::class);
                $promo = $promoService->validateCode($promoCode, (float) $subtotal);
                $promotionId = $promo['promotion_id'];
                $discountAmount = $promo['discount'];

                // Increment usage
                \App\Modules\Promotions\Models\Promotion::where('id', $promotionId)->lockForUpdate()->increment('usage_count');
            }

            // ── 4. Compute delivery fee via PostGIS ───────────────────────
            $deliveryFee = $this->calculateDeliveryFee(
                $merchant,
                (float) $payload['address']['lat'],
                (float) $payload['address']['lng'],
            );

            // ── 5. Persist the order ──────────────────────────────────────
            $order = Order::create([
                'order_number'              => 'MA-' . strtoupper(Str::random(8)),
                'customer_id'               => $customerId,
                'merchant_id'               => $merchant->id,
                'rider_id'                  => null,
                'zone_id'                   => $merchant->zone_id,
                'status'                    => 'pending',
                'subtotal'                  => $subtotal,
                'delivery_fee'              => $deliveryFee,
                'service_fee'               => 0,
                'discount'                  => 0,
                'total'                     => $subtotal + $deliveryFee,
                'payment_method'            => $payload['payment_method'],
                'payment_status'            => $payload['payment_method'] === 'cash' ? 'pending' : 'unpaid',
                'delivery_address_snapshot' => [
                    'landmark'       => $payload['address']['landmark'],
                    'delivery_notes' => $payload['address']['delivery_notes'] ?? null,
                    'lat'            => (float) $payload['address']['lat'],
                    'lng'            => (float) $payload['address']['lng'],
                ],
            ]);

            foreach ($lines as $line) {
                OrderItem::create(array_merge($line, ['order_id' => $order->id]));
            }

            // ── 6. Cash orders auto-confirm; digital orders wait for payment ──
            if ($payload['payment_method'] === 'cash') {
                $this->stateMachine->transition($order, 'confirmed', [
                    'actor_type' => 'system',
                    'reason'     => 'Cash on delivery — auto-confirmed',
                ]);
            }

            // ── 7. Notify merchant (push + realtime) ──────────────────────
            $this->notifyMerchant($order->fresh(['merchant.owner', 'items']));

            return $order->fresh(['items', 'merchant:id,name,phone,cover_image_url']);
        });
    }

    /**
     * Base 30 ETB + 8 ETB per km beyond the first km.
     * Uses PostGIS geodesic distance between merchant and customer.
     */
    private function calculateDeliveryFee(Merchant $merchant, float $lat, float $lng): float
    {
        $row = DB::selectOne(
            'SELECT ST_Distance(
                (SELECT location FROM merchants WHERE id = ?),
                ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography
            ) / 1000 AS km',
            [$merchant->id, $lng, $lat]
        );

        $distanceKm = (float) ($row->km ?? 0);
        $base       = 30.0;
        $perKm      = 8.0;

        return round($base + max(0, $distanceKm - 1) * $perKm, 2);
    }

    /**
     * Push to the merchant's owner + broadcast on merchant.{id} channel.
     */
    private function notifyMerchant(Order $order): void
    {
        $merchant = $order->merchant;
        if (!$merchant) return;

        // Realtime (merchant PWA already subscribes to this channel)
        // The existing OrderStatusChanged event fires on state transitions,
        // but for the initial "new order" notification we send a dedicated event.
        try {
            broadcast(new \App\Modules\Merchants\Events\NewOrderReceived($order))->toOthers();
        } catch (\Throwable $e) {
            // Don't let broadcast failure roll back the order
            \Log::warning('merchant.broadcast_failed', ['order_id' => $order->id, 'error' => $e->getMessage()]);
        }

        // Push notification to merchant owner (in case dashboard is closed)
        if ($merchant->owner) {
            $this->push->sendToUser(
                $merchant->owner,
                '🔔 New order',
                "#{$order->order_number} · " . number_format((float) $order->total, 0) . ' ETB',
                [
                    'type'     => 'new_order',
                    'order_id' => $order->id,
                ],
            );
        }
    }
}