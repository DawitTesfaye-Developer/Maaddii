<?php
namespace App\Modules\Payments\Http\Controllers;

use App\Modules\Admin\Services\AdminActionLogger;
use App\Modules\Payments\Models\MerchantPayout;
use App\Modules\Payments\Services\PayoutService;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Carbon\Carbon;

class AdminPayoutController extends Controller
{
    /**
     * GET /api/v1/admin/payouts
     */
    public function index(Request $request)
    {
        $q = MerchantPayout::with('merchant:id,name');

        if ($status = $request->query('status')) $q->where('status', $status);
        if ($merchantId = $request->query('merchant_id')) $q->where('merchant_id', $merchantId);
        if ($from = $request->query('from')) $q->where('created_at', '>=', $from);
        if ($to = $request->query('to')) $q->where('created_at', '<=', $to);

        return $q->orderByDesc('created_at')->paginate(25)->withQueryString();
    }

    /**
     * GET /api/v1/admin/payouts/{payout}
     */
    public function show(MerchantPayout $payout)
    {
        $payout->load([
            'merchant:id,name,phone',
            'items.ledgerEntry.order:id,order_number,subtotal,delivered_at',
            'createdBy:id,name',
            'approvedBy:id,name',
        ]);
        return response()->json($payout);
    }

    /**
     * POST /api/v1/admin/payouts/generate
     * Body: { date?, period_start?, period_end?, driver? }
     */
    public function generate(Request $request, PayoutService $payouts, AdminActionLogger $logger)
    {
        $data = $request->validate([
            'period_start' => ['nullable', 'date'],
            'period_end'   => ['nullable', 'date', 'after_or_equal:period_start'],
            'date'         => ['nullable', 'date'],
            'driver'       => ['nullable', 'in:manual,chapa_transfer'],
        ]);

        if (!empty($data['period_start']) && !empty($data['period_end'])) {
            $start = Carbon::parse($data['period_start'])->startOfDay();
            $end   = Carbon::parse($data['period_end'])->endOfDay();
        } else {
            $d = !empty($data['date']) ? Carbon::parse($data['date']) : now()->subDay();
            $start = $d->copy()->startOfDay();
            $end   = $d->copy()->endOfDay();
        }

        $result = $payouts->generateBatch(
            $start,
            $end,
            $request->user()->id,
            $data['driver'] ?? 'manual'
        );

        $logger->log($request, 'payout.generate', 'payout_batch', 0,
            "Generated {$result['generated']} payouts for {$start->toDateString()}–{$end->toDateString()}",
            [], $result);

        return response()->json($result);
    }

    /**
     * POST /api/v1/admin/payouts/{payout}/approve
     */
    public function approve(Request $request, MerchantPayout $payout, PayoutService $payouts, AdminActionLogger $logger)
    {
        $before = ['status' => $payout->status];

        $updated = $payouts->process($payout, $request->user()->id);

        $logger->log($request, 'payout.approve', 'payout', $payout->id,
            "Processed via {$payout->driver}", $before, ['status' => $updated->status]);

        return response()->json($updated);
    }

    /**
     * POST /api/v1/admin/payouts/{payout}/cancel
     */
    public function cancel(Request $request, MerchantPayout $payout, PayoutService $payouts, AdminActionLogger $logger)
    {
        $data = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:500']]);
        $before = ['status' => $payout->status];

        $updated = $payouts->cancel($payout);

        $logger->log($request, 'payout.cancel', 'payout', $payout->id,
            $data['reason'], $before, ['status' => 'cancelled']);

        return response()->json($updated);
    }
}