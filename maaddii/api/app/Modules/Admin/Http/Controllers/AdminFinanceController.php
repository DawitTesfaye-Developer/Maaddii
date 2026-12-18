<?php

namespace App\Modules\Admin\Http\Controllers;

use App\Modules\Admin\Services\AdminActionLogger;
use App\Modules\Merchants\Models\Merchant;
use App\Modules\Orders\Models\Order;
use App\Modules\Payments\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;

class AdminFinanceController extends Controller
{
    public function reconciliation(Request $request): JsonResponse
    {
        $from = $request->date('from') ?? now()->subDays(7)->startOfDay();
        $to   = $request->date('to')   ?? now()->endOfDay();

        $byGateway = Payment::whereBetween('created_at', [$from, $to])
            ->selectRaw('gateway, status, COUNT(*) as count, SUM(amount) as total')
            ->groupBy('gateway', 'status')
            ->get()
            ->groupBy('gateway')
            ->map(fn ($rows) => $rows->keyBy('status'));

        $cashOutstanding = (float) Order::where('payment_method', 'cash')
            ->whereIn('status', ['picked_up', 'delivered', 'completed'])
            ->whereBetween('created_at', [$from, $to])
            ->sum('total');

        return response()->json([
            'period'            => ['from' => $from, 'to' => $to],
            'by_gateway'        => $byGateway,
            'cash_outstanding'  => round($cashOutstanding, 2),
        ]);
    }

    public function payouts(Request $request): JsonResponse
    {
        $from = $request->date('from') ?? now()->subDays(1)->startOfDay();
        $to   = $request->date('to')   ?? now()->endOfDay();

        $payouts = Merchant::query()
            ->select([
                'merchants.id',
                'merchants.name',
                'merchants.commission_rate',
                DB::raw('COALESCE(SUM(orders.total), 0) as gross'),
                DB::raw('COALESCE(SUM(orders.total * (merchants.commission_rate / 100.0)), 0) as commission'),
                DB::raw('COALESCE(SUM(orders.total * (1 - merchants.commission_rate / 100.0)), 0) as net_payout'),
                DB::raw('COUNT(orders.id) as order_count'),
            ])
            ->leftJoin('orders', function ($j) use ($from, $to) {
                $j->on('orders.merchant_id', '=', 'merchants.id')
                  ->whereBetween('orders.created_at', [$from, $to])
                  ->whereIn('orders.status', ['delivered', 'completed'])
                  ->where('orders.payment_status', 'success');
            })
            ->groupBy('merchants.id', 'merchants.name', 'merchants.commission_rate')
            ->havingRaw('SUM(orders.total) > 0')
            ->orderByDesc('gross')
            ->get();

        return response()->json([
            'period'  => ['from' => $from, 'to' => $to],
            'payouts' => $payouts,
        ]);
    }

    public function generateBatch(
        Request $request,
        AdminActionLogger $logger,
    ): JsonResponse {
        $data = $request->validate([
            'from' => ['required', 'date'],
            'to'   => ['required', 'date', 'after:from'],
        ]);

        $batchId = 'PB-' . now()->format('YmdHis');

        $logger->log(
            $request,
            'finance.payout_batch_generate',
            'payout_batch',
            0,
            "Generated batch {$batchId}",
            [],
            ['batch_id' => $batchId] + $data
        );

        return response()->json([
            'message'  => 'Payout batch queued.',
            'batch_id' => $batchId,
        ]);
    }

    public function refund(
        Request $request,
        Payment $payment,
        AdminActionLogger $logger,
    ): JsonResponse {
        $data = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:500'],
        ]);

        if ($payment->status !== 'success') {
            abort(422, 'Only successful payments can be refunded.');
        }

        $before = [
            'status'               => $payment->status,
            'order_payment_status' => $payment->order->payment_status,
        ];

        $payment->update(['status' => 'refunded']);
        $payment->order->update(['payment_status' => 'refunded']);

        $logger->log(
            $request,
            'payment.refund',
            'payment',
            $payment->id,
            $data['reason'],
            $before,
            ['status' => 'refunded']
        );

        return response()->json(['message' => 'Refund recorded.']);
    }
}