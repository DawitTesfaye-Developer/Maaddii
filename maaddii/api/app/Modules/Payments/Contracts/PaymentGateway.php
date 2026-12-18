<?php
namespace App\Modules\Payments\Contracts;

use App\Modules\Orders\Models\Order;

interface PaymentGateway
{
    public function name(): string;

    /**
     * Initiate a payment. Returns either:
     *  - ['status' => 'pending', 'checkout_url' => 'https://...']  → customer must be redirected
     *  - ['status' => 'success']                                    → immediate (cash)
     */
    public function initiate(Order $order, string $idempotencyKey): array;

    /**
     * Handle the webhook payload from the gateway.
     * Must verify signature and return the payment status ('success' | 'failed' | 'pending').
     */
    public function handleCallback(array $payload, array $headers, string $rawBody): string;

    /**
     * Verify a transaction by reference (used for polling).
     * Returns 'success' | 'failed' | 'pending'.
     */
    public function verify(string $gatewayReference): string;

    /**
     * Refund (full or partial). Returns true on success.
     */
    public function refund(string $gatewayReference, float $amount, string $reason = ''): bool;
}