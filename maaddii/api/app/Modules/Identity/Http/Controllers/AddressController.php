<?php
namespace App\Modules\Identity\Http\Controllers;

use App\Modules\Identity\Models\Address;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;

class AddressController extends Controller
{
    public function index(Request $request)
    {
        $rows = Address::where('user_id', $request->user()->id)
            ->orderByDesc('is_default')
            ->orderByDesc('updated_at')
            ->get();

        // Attach lat/lng via raw query (geography column isn't auto-serialized)
        $coords = DB::table('addresses')
            ->where('user_id', $request->user()->id)
            ->select('id',
                DB::raw('ST_Y(location::geometry) AS lat'),
                DB::raw('ST_X(location::geometry) AS lng'))
            ->get()->keyBy('id');

        return response()->json([
            'data' => $rows->map(fn ($a) => array_merge($a->toArray(), [
                'lat' => (float) ($coords[$a->id]->lat ?? 0),
                'lng' => (float) ($coords[$a->id]->lng ?? 0),
            ])),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'label'          => ['required', 'string', 'max:50'],
            'landmark'       => ['required', 'string', 'max:255'],
            'delivery_notes' => ['nullable', 'string', 'max:500'],
            'lat'            => ['required', 'numeric', 'between:-90,90'],
            'lng'            => ['required', 'numeric', 'between:-180,180'],
            'is_default'     => ['nullable', 'boolean'],
        ]);

        return DB::transaction(function () use ($data, $request) {
            if (!empty($data['is_default'])) {
                Address::where('user_id', $request->user()->id)->update(['is_default' => false]);
            }

            $addr = Address::create([
                'user_id'        => $request->user()->id,
                'label'          => $data['label'],
                'landmark'       => $data['landmark'],
                'delivery_notes' => $data['delivery_notes'] ?? null,
                'is_default'     => !empty($data['is_default']),
            ]);

            DB::statement(
                'UPDATE addresses SET location = ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography WHERE id = ?',
                [$data['lng'], $data['lat'], $addr->id]
            );

            return response()->json([
                'address' => $addr->fresh(),
                'lat'     => (float) $data['lat'],
                'lng'     => (float) $data['lng'],
            ], 201);
        });
    }

    public function update(Request $request, Address $address)
    {
        if ($address->user_id !== $request->user()->id) abort(403);

        $data = $request->validate([
            'label'          => ['sometimes', 'string', 'max:50'],
            'landmark'       => ['sometimes', 'string', 'max:255'],
            'delivery_notes' => ['sometimes', 'nullable', 'string', 'max:500'],
            'lat'            => ['sometimes', 'numeric', 'between:-90,90'],
            'lng'            => ['sometimes', 'numeric', 'between:-180,180'],
            'is_default'     => ['sometimes', 'boolean'],
        ]);

        return DB::transaction(function () use ($data, $request, $address) {
            if (!empty($data['is_default'])) {
                Address::where('user_id', $request->user()->id)
                    ->where('id', '!=', $address->id)
                    ->update(['is_default' => false]);
            }

            $address->update(array_filter($data, fn ($k) => !in_array($k, ['lat', 'lng']), ARRAY_FILTER_USE_KEY));

            if (isset($data['lat'], $data['lng'])) {
                DB::statement(
                    'UPDATE addresses SET location = ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography WHERE id = ?',
                    [$data['lng'], $data['lat'], $address->id]
                );
            }

            return response()->json(['address' => $address->fresh()]);
        });
    }

    public function destroy(Request $request, Address $address)
    {
        if ($address->user_id !== $request->user()->id) abort(403);
        $address->delete();
        return response()->json(['message' => 'Address deleted.']);
    }
}