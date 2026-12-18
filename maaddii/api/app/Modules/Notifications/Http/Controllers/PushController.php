<?php
namespace App\Modules\Notifications\Http\Controllers;

use App\Modules\Notifications\Models\PushToken;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;

class PushController extends Controller
{
    public function register(Request $request)
    {
        $data = $request->validate([
            'token'    => ['required', 'string', 'max:200'],
            'platform' => ['required', 'in:ios,android,web'],
        ]);

        PushToken::updateOrCreate(
            ['token' => $data['token']],
            [
                'user_id'      => $request->user()->id,
                'platform'     => $data['platform'],
                'last_seen_at' => now(),
            ]
        );

        return response()->json(['ok' => true]);
    }

    public function unregister(Request $request)
    {
        $data = $request->validate(['token' => ['required', 'string']]);

        PushToken::where('token', $data['token'])
            ->where('user_id', $request->user()->id)
            ->delete();

        return response()->json(['ok' => true]);
    }
}