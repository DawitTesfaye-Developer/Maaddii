<?php
namespace App\Console\Commands;

use App\Modules\Payments\Services\PayoutService;
use Illuminate\Console\Command;

class GenerateDailyPayouts extends Command
{
    protected $signature = 'payouts:generate-daily
                            {--date= : Date in Y-m-d (default: yesterday)}
                            {--driver=manual : Driver (manual|chapa_transfer)}';

    protected $description = 'Generate pending payout batches for all merchants with unpaid credits';

    public function handle(PayoutService $payouts): int
    {
        $date = $this->option('date')
            ? \Carbon\Carbon::parse($this->option('date'))
            : now()->subDay();

        $start = $date->copy()->startOfDay();
        $end   = $date->copy()->endOfDay();

        $this->info("Generating payouts for {$start->toDateString()}…");

        $result = $payouts->generateBatch($start, $end, null, $this->option('driver'));

        $this->info("✓ Generated {$result['generated']} payout(s) totaling {$result['total_amount']} ETB.");
        return self::SUCCESS;
    }
}