<?php
namespace App\Modules\Orders\Http\Controllers;

use App\Modules\Orders\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;

class CustomerOrderController extends Controller
{
    public function index(Request $request)
    {
        return Order::where('customer_id', $request->user()->id)
            ->with(['merchant:id,name,cover_image_url', 'items'])
            ->orderByDesc('created_at')
            ->paginate(20);
    }

public function show(Request $request, Order $order)
{
    if ($order->customer_id !== $request->user()->id) abort(403);

    $order->load([
        'items',
        'statusEvents' => fn ($q) => $q->orderBy('created_at'),
        'merchant:id,name,phone,cover_image_url,rating_avg,rating_count',
        'rider.user:id,name,phone',
    ]);

    $riderCoords = null;
    if ($order->rider) {
        $coords = \DB::selectOne(
            'SELECT ST_Y(current_location::geometry) AS lat, ST_X(current_location::geometry) AS lng
             FROM riders WHERE id = ? AND current_location IS NOT NULL',
            [$order->rider->id]
        );
        if ($coords && $coords->lat) {
            $riderCoords = ['lat' => (float) $coords->lat, 'lng' => (float) $coords->lng];
        }
    }

    return response()->json([
        'order' => $order,
        'rider_coords' => $riderCoords,     // ← new
    ]);
}
}