<?php
namespace App\Modules\Merchants\Http\Controllers;

use App\Modules\Identity\Models\User;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Hash;

class MerchantAuthController extends Controller
{
    public function login(Request $request)
    {
        $data = $request->validate([
            'phone' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('phone', $data['phone'])->where('role', 'merchant')->first();

        if (!$user || !Hash::check($data['password'], $user->password)) {
            abort(401, 'Invalid credentials.');
        }

        $merchant = $user->merchant;
        if (!$merchant) abort(403, 'No merchant account linked to this user.');
        if (!$merchant->is_active) abort(403, 'Merchant account is suspended.');

        $token = $user->createToken('merchant-web', ['merchant'])->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $user->only(['id', 'name', 'phone', 'email', 'role']),
            'merchant' => $merchant->only(['id', 'name', 'is_open', 'is_active', 'commission_rate']),
        ]);
    }

    public function me(Request $request)
    {
        $merchant = $request->user()->merchant;
        if (!$merchant) abort(403, 'No merchant account.');

        return response()->json([
            'user' => $request->user()->only(['id', 'name', 'phone', 'email', 'role']),
            'merchant' => $merchant,
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Logged out.']);
    }
}