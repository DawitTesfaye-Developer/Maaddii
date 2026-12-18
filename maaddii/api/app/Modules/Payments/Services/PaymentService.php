<?php
namespace App\Modules\Payments\Services;

use App\Modules\Orders\Models\Order;
use App\Modules\Orders\States\OrderStateMachine;
use App\Modules\Payments\Contracts\PaymentGateway;
use App\Modules\Payments\Models\Payment;
use App\Modules\Payments\Models\PaymentWebhookEvent;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class PaymentService
{
    /** @var array<string, PaymentGateway> */
    private array $gateways = [];

    public function __construct(private OrderStateMachine $stateMachine) {}

    public function register(PaymentGateway $gateway): void
    {
        $this->gateways[$gateway->name()] = $gateway;
    }

    public function gateways(): array
    {
        return array_keys($this->gateways);
    }

    public function initiate(Order $order, string $idempotencyKey): Payment
    {
        $gateway = $this->gateways[$order->payment_method]
            ?? throw new \RuntimeException("Unknown gateway {$order->payment_method}");

        $payment = Payment::firstOrCreate(
            ['idempotency_key' => $idempotencyKey],
            [
                'order_id' => $order->id,
                'gateway'  => $gateway->name(),
                'amount'   => $order->total,
                'status'   => 'initiated',
            ]
        );

        // Already initiated and finished — return cached result
        if (in_array($payment->status, ['success', 'failed', 'refunded'], true)) {
            return $payment;
        }

        // Already has a checkout URL — reuse it (idempotent)
        if ($payment->status === 'pending' && $payment->gateway_response) {
            return $payment;
        }

        $result = $gateway->initiate($order, $idempotencyKey);

        $payment->update([
            'status'            => $result['status'] ?? 'pending',
            'gateway_reference' => $result['reference'] ?? null,
            'gateway_response'  => $result,
        ]);

        return $payment;
    }

    /**
     * Called from the webhook controller. Handles signature verification,
     * idempotency, payment status update, order state update.
     */
    public function handleWebhook(string $gatewayName, array $payload, array $headers, string $rawBody): bool
    {
        $gateway = $this->gateways[$gatewayName] ?? null;
        if (!$gateway) {
            Log::warning('payment.webhook.unknown_gateway', ['gateway' => $gatewayName]);
            return false;
        }

        $txRef = $payload['tx_ref'] ?? $payload['outTradeNo'] ?? null;
        $eventId = $txRef ?: hash('sha256', $rawBody);

        // Store the raw event first
        $event = PaymentWebhookEvent::firstOrCreate(
            ['gateway' => $gatewayName, 'event_id' => $eventId],
            ['payload' => $payload, 'event_type' => $payload['event'] ?? null]
        );

        if ($event->processed) {
            return true; // already handled
        }

        try {
            $status = $gateway->handleCallback($payload, $headers, $rawBody);

            $event->update([
                'signature_valid' => true,
                'processed'       => true,
            ]);

            if ($status === 'success' && $txRef) {
                $this->markPaymentSuccess($gatewayName, $txRef);
            }

            return true;
        } catch (\Throwable $e) {
            $event->update([
                'processed'        => false,
                'processing_error' => $e->getMessage(),
            ]);
            Log::error('payment.webhook.failed', [
                'gateway' => $gatewayName,
                'error'   => $e->getMessage(),
            ]);
            return false;
        }
    }

    /**
     * Mark the payment + associated order as paid and advance state.
     */
    private function markPaymentSuccess(string $gatewayName, string $txRef): void
    {
        DB::transaction(function () use ($gatewayName, $txRef) {
            $payment = Payment::where('gateway', $gatewayName)
                ->where('gateway_reference', $txRef)
                ->lockForUpdate()
                ->first();

            if (!$payment || $payment->status === 'success') return;

            $payment->update(['status' => 'success']);

            $order = $payment->order()->lockForUpdate()->first();
            if (!$order) return;

            $order->update(['payment_status' => 'success']);

            // Cash orders confirm at creation; digital orders confirm here
            if ($order->status === 'pending') {
                $this->stateMachine->transition($order, 'confirmed', [
                    'actor_type' => 'system',
                    'reason'     => "{$gatewayName} payment confirmed",
                ]);
            }
        });
    }
}