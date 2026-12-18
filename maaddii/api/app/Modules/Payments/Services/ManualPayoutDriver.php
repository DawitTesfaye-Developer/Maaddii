<?php
namespace App\Modules\Payments\Services;

use App\Modules\Payments\Models\MerchantPayout;

class ManualPayoutDriver implements PayoutDriver
{
    public function name(): string
    {
        return 'manual';
    }

    public function send(MerchantPayout $payout): array
    {
        // Manual means the admin performed a bank transfer offline
        // and now marks it as done in the system. No external call.
        return [
            'success'        => true,
            'reference'      => 'MANUAL-' . $payout->payout_number,
            'failure_reason' => null,
        ];
    }
}