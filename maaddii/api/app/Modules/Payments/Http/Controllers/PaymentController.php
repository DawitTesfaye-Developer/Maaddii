<?php
namespace App\Modules\Payments\Http\Controllers;

use App\Modules\Orders\Models\Order;
use App\Modules\Payments\Models\Payment;
use App\Modules\Payments\Services\PaymentService;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class PaymentController extends Controller
{
    public function initiate(Request $request, Order $order, PaymentService $payments)
    {
        if ($order->customer_id !== $request->user()->id) abort(403);
        if ($order->payment_status === 'success') abort(422, 'Order already paid.');
        if ($order->payment_method === 'cash') abort(422, 'Cash orders do not require digital payment.');

        // One idempotency key per attempt; reusing the same one returns the same checkout URL
        $idempotencyKey = $request->input('idempotency_key')
            ?? Str::uuid()->toString();

        $payment = $payments->initiate($order, $idempotencyKey);

        return response()->json([
            'payment_id'    => $payment->id,
            'status'        => $payment->status,
            'checkout_url'  => $payment->gateway_response['checkout_url'] ?? null,
        ]);
    }

    public function status(Request $request, Payment $payment)
    {
        if ($payment->order->customer_id !== $request->user()->id) abort(403);

        return response()->json([
            'payment_id' => $payment->id,
            'status'     => $payment->status,
            'order_id'   => $payment->order_id,
        ]);
    }

    /**
     * Unauthenticated webhook — signature verified inside PaymentService.
     */
    public function callback(Request $request, string $gateway, PaymentService $payments)
    {
        $raw    = $request->getContent();
        $payload = json_decode($raw, true) ?: [];
        $headers = $request->headers->all();

        Log::info('payment.webhook.received', [
            'gateway' => $gateway,
            'tx_ref'  => $payload['tx_ref'] ?? $payload['outTradeNo'] ?? null,
        ]);

        $ok = $payments->handleWebhook($gateway, $payload, $headers, $raw);

        return response()->json(['received' => $ok]);
    }
}