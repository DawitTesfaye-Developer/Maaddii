<?php
namespace App\Modules\Promotions\Services;

use App\Modules\Promotions\Models\Promotion;
use DomainException;

class PromotionService
{
    /**
     * Validate a promo code against a subtotal.
     * Throws DomainException if invalid.
     */
    public function validateCode(string $code, float $subtotal): array
    {
        $promo = Promotion::where('code', strtoupper($code))->first();

        if (!$promo) {
            throw new DomainException('Invalid promo code.');
        }
        if (!$promo->is_active) {
            throw new DomainException('This promo code is no longer active.');
        }
        if ($promo->expires_at && $promo->expires_at->isPast()) {
            throw new DomainException('This promo code has expired.');
        }
        if ($promo->usage_limit !== null && $promo->usage_count >= $promo->usage_limit) {
            throw new DomainException('This promo code has reached its usage limit.');
        }
        if ($subtotal < (float) $promo->min_order_amount) {
            throw new DomainException("Order minimum for this code is {$promo->min_order_amount} ETB.");
        }

        $discount = 0.0;
        if ($promo->type === 'percentage') {
            $discount = $subtotal * ((float) $promo->value / 100);
            if ($promo->max_discount !== null) {
                $discount = min($discount, (float) $promo->max_discount);
            }
        } else {
            $discount = (float) $promo->value;
        }

        // Cap discount at subtotal
        $discount = min($discount, $subtotal);

        return [
            'promotion_id' => $promo->id,
            'code'         => $promo->code,
            'discount'     => round($discount, 2),
            'description'  => $promo->description,
        ];
    }
}