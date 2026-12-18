<?php
namespace App\Modules\Payments\Services;

use App\Modules\Orders\Models\Order;
use App\Modules\Payments\Models\MerchantLedgerEntry;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class LedgerService
{
    /**
     * Record ledger entries for a delivered, digitally-paid order.
     * Idempotent — calling twice creates the entries only once.
     */
    public function recordOrderDelivery(Order $order): void
    {
        // Only digital payments flow through the ledger
        if ($order->payment_method === 'cash' || $order->payment_status !== 'success') {
            return;
        }

        $merchant = $order->merchant;
        if (!$merchant) return;

        $subtotal = (float) $order->subtotal;
        $rate     = (float) $merchant->commission_rate;
        $commission = round($subtotal * ($rate / 100), 2);
        $merchantShare = round($subtotal - $commission, 2);

        DB::transaction(function () use ($order, $merchant, $subtotal, $commission, $merchantShare) {
            // Merchant's food revenue
            MerchantLedgerEntry::firstOrCreate(
                [
                    'order_id'         => $order->id,
                    'type'             => 'sale',
                    'beneficiary_type' => 'merchant',
                    'beneficiary_id'   => $merchant->id,
                ],
                [
                    'merchant_id' => $merchant->id,
                    'amount'      => $merchantShare,
                    'currency'    => 'ETB',
                    'description' => "Order {$order->order_number} — food sales",
                ]
            );

            // Platform commission (tracked but not paid out to merchant)
            MerchantLedgerEntry::firstOrCreate(
                [
                    'order_id'         => $order->id,
                    'type'             => 'commission',
                    'beneficiary_type' => 'platform',
                    'beneficiary_id'   => null,
                ],
                [
                    'merchant_id' => $merchant->id,
                    'amount'      => $commission,
                    'currency'    => 'ETB',
                    'description' => "Order {$order->order_number} — platform commission",
                ]
            );
        });
    }

    /**
     * Reverse ledger entries when an order is refunded.
     */
    public function recordRefund(Order $order, float $refundAmount, string $reason = ''): void
    {
        $merchant = $order->merchant;
        if (!$merchant) return;

        $subtotal = (float) $order->subtotal;
        $rate     = (float) $merchant->commission_rate;
        $commission = round($subtotal * ($rate / 100), 2);
        $merchantShare = round($subtotal - $commission, 2);

        DB::transaction(function () use ($order, $merchant, $commission, $merchantShare, $reason) {
            MerchantLedgerEntry::create([
                'merchant_id'      => $merchant->id,
                'order_id'         => $order->id,
                'type'             => 'refund',
                'beneficiary_type' => 'merchant',
                'beneficiary_id'   => $merchant->id,
                'amount'           => -$merchantShare,
                'currency'         => 'ETB',
                'description'      => "Refund for {$order->order_number}: {$reason}",
            ]);

            MerchantLedgerEntry::create([
                'merchant_id'      => $merchant->id,
                'order_id'         => $order->id,
                'type'             => 'refund',
                'beneficiary_type' => 'platform',
                'beneficiary_id'   => null,
                'amount'           => -$commission,
                'currency'         => 'ETB',
                'description'      => "Refund for {$order->order_number}: {$reason}",
            ]);
        });
    }

    /**
     * Compute the current unpaid balance for a merchant.
     */
    public function merchantBalance(int $merchantId): array
    {
        $row = MerchantLedgerEntry::forMerchant($merchantId)
            ->unpaid()
            ->where('beneficiary_type', 'merchant')
            ->selectRaw('COALESCE(SUM(amount), 0) AS balance, COUNT(*) AS entry_count')
            ->first();

        return [
            'balance' => round((float) $row->balance, 2),
            'pending_entries' => (int) $row->entry_count,
        ];
    }
}