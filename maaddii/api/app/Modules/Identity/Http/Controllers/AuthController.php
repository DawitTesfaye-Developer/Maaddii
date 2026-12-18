<?php

namespace App\Modules\Identity\Http\Controllers;

use App\Modules\Identity\Models\User;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    public function requestOtp(Request $request)
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'regex:/^\+251[0-9]{9}$/'],
            'role'  => ['required', Rule::in(['customer', 'rider'])],
        ]);

        $code = random_int(100000, 999999);
        Cache::put("otp:{$data['phone']}", $code, now()->addMinutes(5));

        return response()->json([
            'message'    => 'OTP sent',
            'debug_code' => app()->isLocal() ? $code : null,
        ]);
    }

    public function verifyOtp(Request $request)
    {
        $data = $request->validate([
            'phone' => ['required', 'string'],
            'code'  => ['required', 'string', 'size:6'],
            'role'  => ['required', Rule::in(['customer', 'rider'])],
        ]);

        $cached = Cache::pull("otp:{$data['phone']}");
        if (!$cached || $cached !== $data['code']) {
            abort(422, 'Invalid or expired OTP.');
        }

        $user = User::firstOrCreate(
            ['phone' => $data['phone']],
            ['name' => 'Maaddii User', 'role' => $data['role']]
        );

        $token = $user->createToken("mobile-{$data['role']}", [$data['role']])->plainTextToken;

        return response()->json([
            'token' => $token,
            'user'  => $user->only(['id', 'name', 'phone', 'role']),
        ]);
    }

    public function profile(Request $request)
    {
        return response()->json([
            'user' => $request->user()->only(['id', 'name', 'phone', 'email', 'role']),
        ]);
    }
}
