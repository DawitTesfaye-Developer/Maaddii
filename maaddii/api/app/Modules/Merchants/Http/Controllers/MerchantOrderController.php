<?php
namespace App\Modules\Merchants\Http\Controllers;

use App\Modules\Orders\Models\Order;
use App\Modules\Orders\States\OrderStateMachine;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;

class MerchantOrderController extends Controller
{
    private function merchant(Request $request)
    {
        $m = $request->user()->merchant;
        if (!$m) abort(403, 'No merchant account.');
        return $m;
    }

    public function active(Request $request)
    {
        $merchant = $this->merchant($request);

        return Order::where('merchant_id', $merchant->id)
            ->whereIn('status', ['pending', 'confirmed', 'preparing', 'ready_for_pickup'])
            ->with(['customer:id,name,phone', 'items'])
            ->orderBy('created_at')
            ->get()
            ->map(fn ($o) => [
                'id' => $o->id,
                'order_number' => $o->order_number,
                'status' => $o->status,
                'total' => (float) $o->total,
                'created_at' => $o->created_at,
                'customer' => $o->customer,
                'delivery_address_snapshot' => $o->delivery_address_snapshot,
                'items' => $o->items->map(fn ($i) => [
                    'name' => $i->name_snapshot,
                    'quantity' => $i->quantity,
                    'unit_price' => (float) $i->unit_price,
                    'line_total' => (float) $i->line_total,
                ]),
            ]);
    }

    public function history(Request $request)
    {
        $merchant = $this->merchant($request);

        return Order::where('merchant_id', $merchant->id)
            ->whereIn('status', ['delivered', 'completed', 'cancelled'])
            ->with('customer:id,name,phone')
            ->orderByDesc('created_at')
            ->paginate(25);
    }

    public function accept(Request $request, Order $order, OrderStateMachine $sm)
    {
        $merchant = $this->merchant($request);
        if ($order->merchant_id !== $merchant->id) abort(403);
        if ($order->status !== 'pending') abort(422, 'Order is not pending.');

        $sm->transition($order, 'confirmed', [
            'actor_type' => 'merchant',
            'actor_id' => $request->user()->id,
        ]);

        return response()->json(['order' => $order->fresh()]);
    }

    public function reject(Request $request, Order $order, OrderStateMachine $sm)
    {
        $merchant = $this->merchant($request);
        if ($order->merchant_id !== $merchant->id) abort(403);

        $data = $request->validate(['reason' => ['required', 'string', 'min:3', 'max:300']]);

        $sm->transition($order, 'cancelled', [
            'actor_type' => 'merchant',
            'actor_id' => $request->user()->id,
            'reason' => $data['reason'],
        ]);

        $order->update(['cancellation_reason' => $data['reason']]);

        return response()->json(['order' => $order->fresh()]);
    }
public function markReady(Request $request, Order $order, OrderStateMachine $sm)
{
    $merchant = $this->merchant($request);
    if ($order->merchant_id !== $merchant->id) abort(403);
    if (!in_array($order->status, ['confirmed', 'preparing'], true)) {
        abort(422, 'Order is not in a state that can be marked ready.');
    }

    if ($order->status === 'confirmed') {
        $sm->transition($order, 'preparing', [
            'actor_type' => 'merchant',
            'actor_id'   => $request->user()->id,
        ]);
    }

    $sm->transition($order, 'ready_for_pickup', [
        'actor_type' => 'merchant',
        'actor_id'   => $request->user()->id,
    ]);

    // Auto-dispatch nearest rider
    $rider = app(\App\Modules\Dispatch\Services\RiderMatchingService::class)->assign($order);

    return response()->json([
        'order' => $order->fresh(['rider.user:id,name,phone']),
        'dispatched_to' => $rider?->user?->name,
    ]);
}

}