<?php

namespace App\Modules\Admin\Http\Controllers;

use App\Modules\Identity\Models\User;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Hash;

class AdminAuthController extends Controller
{
    public function login(Request $request)
    {
        $data = $request->validate([
            'phone' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('phone', $data['phone'])->where('role', 'admin')->first();

        if (!$user || !Hash::check($data['password'], $user->password)) {
            abort(401, 'Invalid credentials.');
        }

        $token = $user->createToken('admin-web', ['admin'])->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $user->only(['id', 'name', 'phone', 'email', 'role']),
        ]);
    }

    public function profile(Request $request)
    {
        return $request->user()->only(['id', 'name', 'phone', 'email', 'role']);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Logged out.']);
    }
}
