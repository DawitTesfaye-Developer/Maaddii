<?php
namespace App\Modules\Payments\Services;

use App\Modules\Merchants\Models\Merchant;
use App\Modules\Payments\Models\MerchantLedgerEntry;
use App\Modules\Payments\Models\MerchantPayout;
use App\Modules\Payments\Models\MerchantPayoutItem;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class PayoutService
{
    /** @var array<string, PayoutDriver> */
    private array $drivers = [];

    public function __construct()
    {
        $this->drivers['manual']          = new ManualPayoutDriver();
        $this->drivers['chapa_transfer']  = new ChapaTransferDriver();
    }

    public function driverFor(string $name): PayoutDriver
    {
        return $this->drivers[$name] ?? throw new \RuntimeException("Unknown payout driver: {$name}");
    }

    public function availableDrivers(): array
    {
        return array_keys($this->drivers);
    }

    /**
     * Generate pending payouts for all merchants with unpaid credits.
     *
     * @return array{generated: int, total_amount: float}
     */
    public function generateBatch(Carbon $periodStart, Carbon $periodEnd, ?int $createdBy = null, string $driver = 'manual'): array
    {
        $generated = 0;
        $totalAmount = 0.0;

        // Find merchants with any unpaid merchant-credit entries in the period
        $merchants = MerchantLedgerEntry::query()
            ->where('beneficiary_type', 'merchant')
            ->whereNull('paid_at')
            ->whereNull('payout_id')
            ->whereBetween('created_at', [$periodStart, $periodEnd])
            ->distinct()
            ->pluck('merchant_id');

        foreach ($merchants as $merchantId) {
            $payout = $this->generateForMerchant($merchantId, $periodStart, $periodEnd, $createdBy, $driver);
            if ($payout) {
                $generated++;
                $totalAmount += (float) $payout->net_amount;
            }
        }

        return ['generated' => $generated, 'total_amount' => round($totalAmount, 2)];
    }

    /**
     * Create a single payout for one merchant, linking all unpaid credit
     * entries in the period. Returns null if there is nothing to pay out.
     */
    public function generateForMerchant(
        int $merchantId,
        Carbon $periodStart,
        Carbon $periodEnd,
        ?int $createdBy = null,
        string $driver = 'manual',
    ): ?MerchantPayout {
        $merchant = Merchant::find($merchantId);
        if (!$merchant) return null;

        return DB::transaction(function () use ($merchant, $periodStart, $periodEnd, $createdBy, $driver) {
            $entries = MerchantLedgerEntry::query()
                ->forMerchant($merchant->id)
                ->where('beneficiary_type', 'merchant')
                ->unpaid()
                ->notInPayout()
                ->whereBetween('created_at', [$periodStart, $periodEnd])
                ->lockForUpdate()
                ->get();

            if ($entries->isEmpty()) return null;

            $net = round((float) $entries->sum('amount'), 2);
            if ($net <= 0) {
                Log::info('payout.skip_nonpositive', ['merchant_id' => $merchant->id, 'net' => $net]);
                return null;
            }

            // Gross = sum of order subtotals for these ledger entries
            $gross = round((float) $entries
                ->where('type', 'sale')
                ->sum(fn ($e) => $e->order?->subtotal ?? 0), 2);

            // Fallback if orders were purged — gross = net / (1 - commission)
            if ($gross <= 0) {
                $rate = (float) $merchant->commission_rate / 100;
                $gross = $rate < 1 ? round($net / (1 - $rate), 2) : $net;
            }

            $commission = round($gross - $net, 2);

            $payout = MerchantPayout::create([
                'payout_number'      => 'PO-' . now()->format('Ymd') . '-' . strtoupper(Str::random(4)),
                'merchant_id'        => $merchant->id,
                'period_start'       => $periodStart->toDateString(),
                'period_end'         => $periodEnd->toDateString(),
                'gross_amount'       => $gross,
                'commission_amount'  => $commission,
                'net_amount'         => $net,
                'status'             => 'pending',
                'driver'             => $driver,
                'created_by'         => $createdBy,
            ]);

            foreach ($entries as $entry) {
                MerchantPayoutItem::create([
                    'payout_id'       => $payout->id,
                    'ledger_entry_id' => $entry->id,
                    'amount'          => $entry->amount,
                ]);
                $entry->update(['payout_id' => $payout->id]);
            }

            return $payout;
        });
    }

    /**
     * Approve a pending payout and send it via its driver.
     */
    public function process(MerchantPayout $payout, int $approvedBy): MerchantPayout
    {
        if (!in_array($payout->status, ['pending', 'failed'], true)) {
            throw new \RuntimeException("Payout is not in a processable state ({$payout->status}).");
        }

        $payout->update([
            'status'      => 'processing',
            'approved_by' => $approvedBy,
            'approved_at' => now(),
        ]);

        try {
            $driver = $this->driverFor($payout->driver);
            $result = $driver->send($payout);

            if ($result['success']) {
                DB::transaction(function () use ($payout, $result) {
                    $payout->update([
                        'status'    => 'paid',
                        'reference' => $result['reference'],
                        'paid_at'   => now(),
                    ]);
                    MerchantLedgerEntry::where('payout_id', $payout->id)
                        ->update(['paid_at' => now()]);
                });
            } else {
                $payout->update([
                    'status'         => 'failed',
                    'failure_reason' => $result['failure_reason'] ?? 'Driver reported failure',
                ]);
            }
        } catch (\Throwable $e) {
            Log::error('payout.driver_exception', ['payout_id' => $payout->id, 'error' => $e->getMessage()]);
            $payout->update(['status' => 'failed', 'failure_reason' => $e->getMessage()]);
        }

        return $payout->fresh();
    }

    /**
     * Cancel a pending payout before processing.
     * Frees the ledger entries so they can be included in the next batch.
     */
    public function cancel(MerchantPayout $payout): MerchantPayout
    {
        if (!in_array($payout->status, ['pending', 'failed'], true)) {
            throw new \RuntimeException('Only pending or failed payouts can be cancelled.');
        }

        DB::transaction(function () use ($payout) {
            MerchantLedgerEntry::where('payout_id', $payout->id)
                ->update(['payout_id' => null]);
            MerchantPayoutItem::where('payout_id', $payout->id)->delete();
            $payout->update(['status' => 'cancelled']);
        });

        return $payout->fresh();
    }
}