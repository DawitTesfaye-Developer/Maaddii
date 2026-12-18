<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Promotion;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PromotionController extends Controller
{
    /**
     * List currently active promotions available to customers.
     */
    public function index(Request $request): JsonResponse
    {
        $now = Carbon::now();

        $query = Promotion::query()
            ->where('is_active', true)
            ->where(function ($q) use ($now) {
                $q->whereNull('starts_at')->orWhere('starts_at', '<=', $now);
            })
            ->where(function ($q) use ($now) {
                $q->whereNull('ends_at')->orWhere('ends_at', '>=', $now);
            })
            ->where(function ($q) {
                $q->whereNull('max_uses')
                    ->orWhereColumn('used_count', '<', 'max_uses');
            });

        if ($request->filled('restaurant_id')) {
            $query->where(function ($q) use ($request) {
                $q->whereNull('restaurant_id')
                    ->orWhere('restaurant_id', $request->integer('restaurant_id'));
            });
        }

        $promotions = $query->orderByDesc('created_at')->get();

        return response()->json([
            'data' => $promotions,
        ]);
    }

    /**
     * Validate a promo code against an order subtotal and return the computed discount.
     */
    public function validateCode(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50'],
            'subtotal' => ['required', 'numeric', 'min:0'],
            'restaurant_id' => ['nullable', 'integer'],
        ]);

        $code = strtoupper(trim($validated['code']));
        $subtotal = (float) $validated['subtotal'];
        $now = Carbon::now();

        $promotion = Promotion::whereRaw('UPPER(code) = ?', [$code])->first();

        if (! $promotion || ! $promotion->is_active) {
            return response()->json([
                'valid' => false,
                'message' => 'Invalid or inactive promotion code.',
            ], 422);
        }

        if ($promotion->starts_at && $now->lt($promotion->starts_at)) {
            return response()->json([
                'valid' => false,
                'message' => 'This promotion has not started yet.',
            ], 422);
        }

        if ($promotion->ends_at && $now->gt($promotion->ends_at)) {
            return response()->json([
                'valid' => false,
                'message' => 'This promotion has expired.',
            ], 422);
        }

        if (! is_null($promotion->max_uses) && $promotion->used_count >= $promotion->max_uses) {
            return response()->json([
                'valid' => false,
                'message' => 'This promotion has reached its usage limit.',
            ], 422);
        }

        if (
            ! is_null($promotion->restaurant_id) &&
            ! empty($validated['restaurant_id']) &&
            (int) $promotion->restaurant_id !== (int) $validated['restaurant_id']
        ) {
            return response()->json([
                'valid' => false,
                'message' => 'This promotion does not apply to the selected restaurant.',
            ], 422);
        }

        if (! is_null($promotion->min_order_amount) && $subtotal < (float) $promotion->min_order_amount) {
            return response()->json([
                'valid' => false,
                'message' => sprintf(
                    'Minimum order amount is %.2f ETB.',
                    (float) $promotion->min_order_amount
                ),
            ], 422);
        }

        $discount = $this->calculateDiscount($promotion, $subtotal);
        $finalTotal = max(0, round($subtotal - $discount, 2));

        return response()->json([
            'valid' => true,
            'code' => $promotion->code,
            'discount_type' => $promotion->discount_type, // 'percentage' or 'fixed'
            'discount_amount' => $discount,
            'subtotal' => round($subtotal, 2),
            'final_total' => $finalTotal,
        ]);
    }

    private function calculateDiscount(Promotion $promotion, float $subtotal): float
    {
        if ($promotion->discount_type === 'percentage') {
            $raw = ($subtotal * (float) $promotion->discount_value) / 100;

            if (! is_null($promotion->max_discount_amount)) {
                $raw = min($raw, (float) $promotion->max_discount_amount);
            }
        } else {
            // 'fixed' amount in ETB
            $raw = (float) $promotion->discount_value;
        }

        return round(min($raw, $subtotal), 2);
    }
}