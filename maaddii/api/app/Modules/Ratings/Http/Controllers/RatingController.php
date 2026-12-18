<?php
namespace App\Modules\Ratings\Http\Controllers;

use App\Modules\Merchants\Models\Merchant;
use App\Modules\Orders\Models\Order;
use App\Modules\Ratings\Models\Rating;
use App\Modules\Riders\Models\Rider;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;

class RatingController extends Controller
{
    /**
     * POST /api/v1/orders/{order}/rate
     * Body: { merchant?: { stars, comment }, rider?: { stars, comment } }
     */
    public function store(Request $request, Order $order)
    {
        if ($order->customer_id !== $request->user()->id) abort(403);
        if (!in_array($order->status, ['delivered', 'completed'], true)) {
            abort(422, 'Order has not been delivered yet.');
        }

        $data = $request->validate([
            'merchant'          => ['nullable', 'array'],
            'merchant.stars'    => ['required_with:merchant', 'integer', 'min:1', 'max:5'],
            'merchant.comment'  => ['nullable', 'string', 'max:500'],
            'rider'             => ['nullable', 'array'],
            'rider.stars'       => ['required_with:rider', 'integer', 'min:1', 'max:5'],
            'rider.comment'     => ['nullable', 'string', 'max:500'],
        ]);

        if (empty($data['merchant']) && empty($data['rider'])) {
            abort(422, 'At least one rating (merchant or rider) is required.');
        }

        DB::transaction(function () use ($order, $data, $request) {
            if (!empty($data['merchant'])) {
                $this->upsertRating(
                    $order, $request->user()->id,
                    'merchant', $order->merchant_id,
                    $data['merchant']
                );
            }
            if (!empty($data['rider']) && $order->rider_id) {
                $this->upsertRating(
                    $order, $request->user()->id,
                    'rider', $order->rider_id,
                    $data['rider']
                );
            }
        });

        return response()->json(['message' => 'Thanks for your feedback!']);
    }

    private function upsertRating(Order $order, int $raterId, string $type, int $targetId, array $data): void
    {
        Rating::updateOrCreate(
            ['order_id' => $order->id, 'rater_id' => $raterId, 'target_type' => $type],
            ['target_id' => $targetId, 'stars' => $data['stars'], 'comment' => $data['comment'] ?? null]
        );

        $stats = Rating::where('target_type', $type)->where('target_id', $targetId)
            ->selectRaw('AVG(stars) AS avg_stars, COUNT(*) AS count')
            ->first();

        if ($type === 'merchant') {
            Merchant::where('id', $targetId)->update([
                'rating_avg'   => round((float) $stats->avg_stars, 2),
                'rating_count' => (int) $stats->count,
            ]);
        } else {
            Rider::where('id', $targetId)->update([
                'rating'       => round((float) $stats->avg_stars, 2),
                'rating_count' => (int) $stats->count,
            ]);
        }
    }

    /**
     * GET /api/v1/merchants/{merchant}/reviews
     */
    public function merchantReviews(Request $request, Merchant $merchant)
    {
        $reviews = Rating::where('target_type', 'merchant')
            ->where('target_id', $merchant->id)
            ->with('rater:id,name')
            ->orderByDesc('created_at')
            ->paginate(20);

        return response()->json([
            'rating_avg'   => (float) $merchant->rating_avg,
            'rating_count' => (int) $merchant->rating_count,
            'reviews'      => $reviews,
        ]);
    }

    /**
     * GET /api/v1/riders/{rider}/reviews
     */
    public function riderReviews(Request $request, Rider $rider)
    {
        $reviews = Rating::where('target_type', 'rider')
            ->where('target_id', $rider->id)
            ->with('rater:id,name')
            ->orderByDesc('created_at')
            ->paginate(20);

        return response()->json([
            'rating_avg'   => (float) $rider->rating,
            'rating_count' => (int) $rider->rating_count,
            'reviews'      => $reviews,
        ]);
    }

    /**
     * GET /api/v1/orders/{order}/my-ratings — what did I already rate on this order?
     */
    public function myRatings(Request $request, Order $order)
    {
        if ($order->customer_id !== $request->user()->id) abort(403);

        $rows = Rating::where('order_id', $order->id)
            ->where('rater_id', $request->user()->id)
            ->get(['target_type', 'stars', 'comment']);

        return response()->json([
            'merchant' => $rows->firstWhere('target_type', 'merchant'),
            'rider'    => $rows->firstWhere('target_type', 'rider'),
        ]);
    }
}