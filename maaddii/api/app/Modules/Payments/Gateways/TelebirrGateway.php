<?php
namespace App\Modules\Payments\Gateways;

use App\Modules\Orders\Models\Order;
use App\Modules\Payments\Contracts\PaymentGateway;
use RuntimeException;

class TelebirrGateway implements PaymentGateway
{
    public function name(): string { return 'telebirr'; }

    public function initiate(Order $order, string $idempotencyKey): array {
        throw new RuntimeException('Telebirr is not configured. Use Chapa or Cash.');
    }

    public function handleCallback(array $payload, array $headers, string $rawBody): string {
        return 'pending';
    }

    public function verify(string $gatewayReference): string {
        return 'pending';
    }

    public function refund(string $gatewayReference, float $amount, string $reason = ''): bool {
        return false;
    }
}
