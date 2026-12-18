<?php
use App\Modules\Orders\Models\Order;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', fn ($user, $id) => (int) $user->id === (int) $id);
Broadcast::channel('admin.live', fn ($user) => $user->role === 'admin');
Broadcast::channel('order.{orderId}', function ($user, $orderId) {
    $order = \App\Modules\Orders\Models\Order::find($orderId);
    if (!$order) return false;
    return $user->id === $order->customer_id
        || $user->role === 'admin'
        || ($user->role === 'rider' && optional($user->rider)->id === $order->rider_id);
});
Broadcast::channel('merchant.{merchantId}', function ($user, $merchantId) {
    return $user->role === 'merchant'
        && $user->merchant
        && (int) $user->merchant->id === (int) $merchantId;
});
Broadcast::channel('rider.{riderId}', function ($user, $riderId) {
    return $user->role === 'rider' && optional($user->rider)->id == $riderId;
});

