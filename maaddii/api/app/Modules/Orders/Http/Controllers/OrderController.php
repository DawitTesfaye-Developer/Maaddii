<?php

namespace App\Modules\Orders\Http\Controllers;

use App\Modules\Merchants\Models\Merchant;
use App\Modules\Merchants\Models\MenuItem;
use App\Modules\Orders\Models\Order;
use App\Modules\Orders\Models\OrderItem;
use App\Modules\Orders\States\OrderStateMachine;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    /**
     * POST /api/v1/orders
     * Create a new order for the authenticated customer.
     */
    public function store(Request $request, OrderStateMachine $sm)
    {
        $data = $request->validate([
            'merchant_id'            => ['required', 'exists:merchants,id'],
            'payment_method'         => ['required', Rule::in(['cash', 'telebirr', 'chapa', 'cbe_birr'])],
            'address'                => ['required', 'array'],
            'address.landmark'       => ['required', 'string', 'max:255'],
            'address.delivery_notes' => ['nullable', 'string', 'max:500'],
            'address.lat'            => ['required', 'numeric', 'between:-90,90'],
            'address.lng'            => ['required', 'numeric', 'between:-180,180'],
            'items'                  => ['required', 'array', 'min:1'],
            'items.*.menu_item_id'   => ['required', 'exists:menu_items,id'],
            'items.*.quantity'       => ['required', 'integer', 'min:1', 'max:50'],
            'promo_code' => ['nullable', 'string', 'max:50'],

        ]);
        $order = $action->execute($data, $request->user()->id, $data['promo_code'] ?? null);

        $order = DB::transaction(function () use ($data, $request, $sm) {
            $merchant = Merchant::lockForUpdate()->findOrFail($data['merchant_id']);

            if (!$merchant->is_active) {
                abort(422, 'Merchant is not available.');
            }
            if (!$merchant->is_open) {
                abort(422, 'Merchant is currently closed.');
            }

            // Load requested menu items that belong to this merchant and lock them
            $menuItems = MenuItem::whereIn('id', collect($data['items'])->pluck('menu_item_id'))
                ->whereIn('menu_category_id', function ($q) use ($merchant) {
                    $q->select('id')->from('menu_categories')->where('merchant_id', $merchant->id);
                })
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            if ($menuItems->count() !== count($data['items'])) {
                abort(422, 'One or more items do not belong to this merchant.');
            }

            $lines = collect($data['items'])->map(function ($row) use ($menuItems) {
                $item = $menuItems->get($row['menu_item_id']);
                if (!$item->is_available) {
                    abort(422, "Item '{$item->name}' is unavailable.");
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
                abort(422, 'Order below merchant minimum of ' . $merchant->min_order_amount . ' ETB.');
            }

            $deliveryFee = $this->calculateDeliveryFee(
                $merchant,
                (float) $data['address']['lat'],
                (float) $data['address']['lng']
            );

            $order = Order::create([
                'order_number'               => 'MA-' . strtoupper(Str::random(8)),
                'customer_id'                => $request->user()->id,
                'merchant_id'                => $merchant->id,
                'rider_id'                   => null,
                'zone_id'                    => $merchant->zone_id,
                'status'                     => 'pending',
                'subtotal'                   => $subtotal,
                'delivery_fee'               => $deliveryFee,
                'service_fee'                => 0,
                'discount'                   => 0,
                'total'                      => $subtotal + $deliveryFee,
                'payment_method'             => $data['payment_method'],
                'payment_status'             => $data['payment_method'] === 'cash' ? 'pending' : 'unpaid',
                'delivery_address_snapshot'  => [
                    'landmark'       => $data['address']['landmark'],
                    'delivery_notes' => $data['address']['delivery_notes'] ?? null,
                    'lat'            => (float) $data['address']['lat'],
                    'lng'            => (float) $data['address']['lng'],
                ],
            ]);

            foreach ($lines as $line) {
                OrderItem::create(array_merge($line, ['order_id' => $order->id]));
            }

            // Cash orders confirm immediately; digital orders wait for payment
            if ($data['payment_method'] === 'cash') {
                $sm->transition($order, 'confirmed', [
                    'actor_type' => 'system',
                    'reason'     => 'Cash on delivery — auto-confirmed',
                ]);
            }

            return $order->fresh(['items', 'merchant:id,name,phone,cover_image_url']);
        });

        return response()->json(['order' => $order], 201);
    }

    /**
     * POST /api/v1/orders/{order}/cancel
     * Cancel a pending or confirmed order by its owner.
     */
   public function cancel(Request $request, Order $order, OrderStateMachine $sm)
    {
        if ($order->customer_id !== $request->user()->id) {
            abort(403, 'You can only cancel your own orders.');
        }

        if (!in_array($order->status, ['pending', 'confirmed'], true)) {
            abort(422, 'Order cannot be cancelled at this stage.');
        }

        $data = $request->validate([
            'reason' => ['required', 'string', 'min:3', 'max:300'],
        ]);

        $sm->transition($order, 'cancelled', [
            'actor_type' => 'customer',
            'actor_id'   => $request->user()->id,
            'reason'     => $data['reason'],
        ]);

        $order->update(['cancellation_reason' => $data['reason']]);

        return response()->json([
            'order'   => $order->fresh(),
            'message' => 'Order cancelled.',
        ]);
    }

    /**
     * Base 30 ETB + 8 ETB per km beyond the first km.
     * Uses PostGIS ST_Distance for accurate geodesic distance.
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
}