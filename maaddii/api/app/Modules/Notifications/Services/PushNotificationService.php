<?php
namespace App\Modules\Notifications\Services;

use App\Modules\Identity\Models\User;
use App\Modules\Notifications\Models\PushToken;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class PushNotificationService
{
    private const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

    public function sendToUser(
        User $user,
        string $title,
        string $body,
        array $data = [],
        ?string $channelId = 'maaddii-orders',
    ): void {
        $tokens = PushToken::where('user_id', $user->id)->pluck('token');
        if ($tokens->isEmpty()) return;

        $messages = $tokens->map(fn ($token) => array_filter([
            'to'        => $token,
            'title'     => $title,
            'body'      => $body,
            'data'      => $data,
            'sound'     => 'default',
            'priority'  => 'high',
            'channelId' => $channelId,
        ]))->values()->all();

        try {
            $response = Http::timeout(5)
                ->withHeaders(['Accept' => 'application/json', 'Content-Type' => 'application/json'])
                ->post(self::EXPO_PUSH_URL, $messages);

            $results = $response->json('data') ?? [];
            foreach ($results as $i => $result) {
                if (($result['status'] ?? '') === 'error'
                    && ($result['details']['error'] ?? '') === 'DeviceNotRegistered') {
                    // Token is dead — clean up
                    PushToken::where('token', $messages[$i]['to'])->delete();
                }
            }
        } catch (\Throwable $e) {
            Log::warning('push.failed', ['user_id' => $user->id, 'error' => $e->getMessage()]);
        }
    }
}