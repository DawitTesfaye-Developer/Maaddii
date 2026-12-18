<?php
namespace App\Modules\Payments\Gateways;

use App\Modules\Orders\Models\Order;
use App\Modules\Payments\Contracts\PaymentGateway;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ChapaGateway implements PaymentGateway
{
    private string $baseUrl;
    private string $secretKey;
    private string $webhookSecret;

    public function __construct()
    {
        $this->baseUrl       = config('services.chapa.base_url', 'https://api.chapa.co/v1');
        $this->secretKey     = (string) config('services.chapa.secret_key');
        $this->webhookSecret = (string) config('services.chapa.webhook_secret');
    }

    public function name(): string
    {
        return 'chapa';
    }

    public function initiate(Order $order, string $idempotencyKey): array
    {
        $customer = $order->customer;
        if (!$customer) {
            return ['status' => 'failed', 'message' => 'Customer missing'];
        }

        $payload = [
            'amount'       => number_format((float) $order->total, 2, '.', ''),
            'currency'     => 'ETB',
            'email'        => $customer->email ?: "customer{$customer->id}@maaddii.et",
            'first_name'   => explode(' ', trim($customer->name))[0] ?? 'Customer',
            'last_name'    => explode(' ', trim($customer->name))[1] ?? 'Maaddii',
            'phone_number' => $customer->phone,
            'tx_ref'       => $order->order_number,      // unique, used later to verify
            'callback_url' => route('payments.callback', ['gateway' => 'chapa']),
            'return_url'   => config('services.chapa.return_url'),
            'customization' => [
                'title'       => 'Maaddii order ' . $order->order_number,
                'description' => 'Food delivery from ' . optional($order->merchant)->name,
            ],
            'meta' => [
                'order_id'        => $order->id,
                'idempotency_key' => $idempotencyKey,
            ],
        ];

        $response = Http::withToken($this->secretKey)
            ->acceptJson()
            ->timeout(15)
            ->post("{$this->baseUrl}/transaction/initialize", $payload);

        if (!$response->successful()) {
            Log::warning('chapa.initiate_failed', ['order' => $order->id, 'body' => $response->json()]);
            return ['status' => 'failed', 'message' => $response->json('message') ?? 'Chapa error'];
        }

        $data = $response->json();
        $checkoutUrl = $data['data']['checkout_url'] ?? null;

        if (!$checkoutUrl) {
            return ['status' => 'failed', 'message' => 'No checkout URL returned.'];
        }

        return [
            'status'       => 'pending',
            'checkout_url' => $checkoutUrl,
            'reference'    => $order->order_number,
            'raw'          => $data,
        ];
    }

    public function handleCallback(array $payload, array $headers, string $rawBody): string
    {
        // Chapa sends 'Chapa-Signature' header (HMAC-SHA256 of raw body)
        $signature = $headers['chapa-signature'][0] ?? $headers['Chapa-Signature'][0] ?? '';
        $expected  = hash_hmac('sha256', $rawBody, $this->webhookSecret);

        if (!$signature || !hash_equals($expected, $signature)) {
            Log::warning('chapa.webhook_signature_invalid');
            return 'pending';
        }

        $txRef = $payload['tx_ref'] ?? null;
        if (!$txRef) return 'pending';

        // Verify against Chapa directly (never trust webhook status alone)
        return $this->verify($txRef);
    }

    public function verify(string $gatewayReference): string
    {
        $response = Http::withToken($this->secretKey)
            ->acceptJson()
            ->timeout(15)
            ->get("{$this->baseUrl}/transaction/verify/{$gatewayReference}");

        if (!$response->successful()) {
            return 'pending';
        }

        $status = $response->json('data.status') ?? 'pending';

        return match ($status) {
            'success'  => 'success',
            'failed'   => 'failed',
            default    => 'pending',
        };
    }

    public function refund(string $gatewayReference, float $amount, string $reason = ''): bool
    {
        $response = Http::withToken($this->secretKey)
            ->acceptJson()
            ->timeout(15)
            ->post("{$this->baseUrl}/refund/{$gatewayReference}", [
                'amount' => number_format($amount, 2, '.', ''),
                'reason' => $reason ?: 'Refund requested by merchant',
            ]);

        return $response->successful() && ($response->json('status') === 'success');
    }
}