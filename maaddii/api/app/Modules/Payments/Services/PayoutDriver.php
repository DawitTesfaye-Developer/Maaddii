<?php
namespace App\Modules\Payments\Services;

use App\Modules\Payments\Models\MerchantPayout;

interface PayoutDriver
{
    public function name(): string;

    /**
     * Send the payout to the merchant.
     * Return ['success' => bool, 'reference' => string|null, 'failure_reason' => string|null].
     */
    public function send(MerchantPayout $payout): array;
}