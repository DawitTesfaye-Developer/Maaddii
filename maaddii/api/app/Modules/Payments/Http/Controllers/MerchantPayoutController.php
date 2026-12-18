<?php
namespace App\Modules\Payments\Http\Controllers;

use App\Modules\Payments\Models\MerchantLedgerEntry;
use App\Modules\Payments\Models\MerchantPayout;
use App\Modules\Payments\Services\LedgerService;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;

class MerchantPayoutController extends Controller
{
    private function merchant(Request $request)
    {
        $m = $request->user()->merchant;
        if (!$m) abort(403, 'No merchant account.');
        return $m;
    }

    /**
     * GET /api/v1/merchant/payouts/summary
     */
    public function summary(Request $request, LedgerService $ledger)
    {
        $merchant = $this->merchant($request);
        $balance  = $ledger->merchantBalance($merchant->id);

        $lastPayout = MerchantPayout::where('merchant_id', $merchant->id)
            ->where('status', 'paid')
            ->orderByDesc('paid_at')
            ->first();

        return response()->json([
            'pending_balance'  => $balance['balance'],
            'pending_entries'  => $balance['pending_entries'],
            'last_payout'      => $lastPayout?->only(['payout_number', 'net_amount', 'paid_at']),
            'commission_rate'  => (float) $merchant->commission_rate,
        ]);
    }

    /**
     * GET /api/v1/merchant/payouts/ledger
     */
    public function ledger(Request $request)
    {
        $merchant = $this->merchant($request);

        $entries = MerchantLedgerEntry::forMerchant($merchant->id)
            ->where('beneficiary_type', 'merchant')
            ->with('order:id,order_number,created_at')
            ->orderByDesc('created_at')
            ->paginate(30);

        return response()->json($entries);
    }

    /**
     * GET /api/v1/merchant/payouts
     */
    public function index(Request $request)
    {
        $merchant = $this->merchant($request);

        return MerchantPayout::where('merchant_id', $merchant->id)
            ->orderByDesc('created_at')
            ->paginate(20);
    }

    /**
     * GET /api/v1/merchant/payouts/{payout}
     */
    public function show(Request $request, MerchantPayout $payout)
    {
        $merchant = $this->merchant($request);
        if ($payout->merchant_id !== $merchant->id) abort(403);

        $payout->load('items.ledgerEntry.order:id,order_number,created_at,subtotal');

        return response()->json($payout);
    }
}