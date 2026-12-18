<?php
namespace App\Modules\Payments\Services;

use App\Modules\Payments\Models\MerchantPayout;

/**
 * Chapa transfer driver — stub.
 *
 * Requires merchant subaccounts (Chapa KYC per merchant).
 * Until then, this driver reports a clear failure so admins know
 * to use manual payouts or configure Chapa subaccounts first.
 */
class ChapaTransferDriver implements PayoutDriver
{
    public function name(): string
    {
        return 'chapa_transfer';
    }

    public function send(MerchantPayout $payout): array
    {
        return [
            'success'        => false,
            'reference'      => null,
            'failure_reason' => 'Chapa subaccount transfers are not configured. Use manual payout.',
        ];
    }
}