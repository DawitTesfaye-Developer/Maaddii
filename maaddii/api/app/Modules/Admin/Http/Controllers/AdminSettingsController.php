<?php

namespace App\Modules\Admin\Http\Controllers;

use App\Modules\Admin\Services\AdminActionLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;

class AdminSettingsController extends Controller
{
    public function show(): JsonResponse
    {
        $zones = DB::table('zones')
            ->select('id', 'name', 'type', 'is_active', 'parent_zone_id')
            ->orderBy('type')
            ->orderBy('name')
            ->get();

        return response()->json([
            'zones'    => $zones,
            'defaults' => [
                'commission_rate'              => 18.00,
                'delivery_fee_base'            => 30.00,
                'delivery_fee_per_km'          => 8.00,
                'cancellation_window_minutes'  => 3,
            ],
        ]);
    }

    public function updateZone(
        Request $request,
        int $zone,
        AdminActionLogger $logger,
    ): JsonResponse {
        $data = $request->validate([
            'is_active' => ['required', 'boolean'],
            'reason'    => ['required', 'string', 'min:5', 'max:500'],
        ]);

        $before = DB::table('zones')->where('id', $zone)->first(['id', 'is_active']);
        if (! $before) {
            abort(404, 'Zone not found.');
        }

        DB::table('zones')->where('id', $zone)->update([
            'is_active'  => $data['is_active'],
            'updated_at' => now(),
        ]);

        $logger->log(
            $request,
            'zone.update',
            'zone',
            $zone,
            $data['reason'],
            ['is_active' => $before->is_active],
            ['is_active' => $data['is_active']]
        );

        return response()->json(['message' => 'Zone updated.']);
    }
}