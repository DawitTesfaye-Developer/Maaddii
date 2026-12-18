<?php

namespace App\Modules\Orders\Http\Controllers;

use App\Modules\Merchants\Models\Merchant;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;

class CustomerCatalogController extends Controller
{
    /**
     * GET /api/v1/merchants
     * Optional query params: lat, lng, zone_id, search
     */
    public function merchants(Request $request)
    {
        $search = $request->query('search');
        $zoneId = $request->query('zone_id');
        $lat    = $request->query('lat');
        $lng    = $request->query('lng');

        // ── Distance-sorted branch ─────────────────────────────────────
        if ($lat !== null && $lng !== null) {
            $rows = DB::table('merchants')
                ->where('is_active', true)
                ->whereNotNull('location')
                ->when($zoneId, fn ($q) => $q->where('zone_id', $zoneId))
                ->when($search, fn ($q) => $q->where('name', 'ilike', "%{$search}%"))
                ->select([
                    'id',
                    'name',
                    'slug',
                    'cover_image_url',
                    'avg_prep_minutes',
                    'min_order_amount',
                    'is_open',
                    'rating_avg',
                    'rating_count',
                    DB::raw(
                        'ST_Distance(location, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography) / 1000 AS distance_km'
                    ),
                ])
                ->addBinding($lng, 'select')
                ->addBinding($lat, 'select')
                ->orderBy('distance_km')
                ->limit(50)
                ->get();

            return response()->json(['data' => $rows]);
        }

        // ── Name-sorted branch (no coords provided) ────────────────────
        $q = Merchant::query()->where('is_active', true);

        if ($zoneId) {
            $q->where('zone_id', $zoneId);
        }
        if ($search) {
            $q->where('name', 'ilike', "%{$search}%");
        }

        return response()->json([
            'data' => $q->orderBy('name')->limit(50)->get([
                'id',
                'name',
                'slug',
                'cover_image_url',
                'avg_prep_minutes',
                'min_order_amount',
                'is_open',
                'rating_avg',
                'rating_count',
            ]),
        ]);
    }

    /**
     * GET /api/v1/merchants/{merchant}/menu
     */
    public function menu(Merchant $merchant)
    {
        if (!$merchant->is_active) {
            abort(404, 'Merchant not available.');
        }

        $merchant->load([
            'menuCategories.items' => fn ($q) => $q->orderBy('sort_order'),
        ]);

        return response()->json([
            'data' => [
                'merchant' => [
                    'id'               => $merchant->id,
                    'name'             => $merchant->name,
                    'slug'             => $merchant->slug,
                    'cover_image_url'  => $merchant->cover_image_url,
                    'is_open'          => $merchant->is_open,
                    'avg_prep_minutes' => $merchant->avg_prep_minutes,
                    'min_order_amount' => (float) $merchant->min_order_amount,
                    'phone'            => $merchant->phone,
                    'rating_avg'       => (float) $merchant->rating_avg,
                    'rating_count'     => (int) $merchant->rating_count,
                ],
                'menu' => $merchant->menuCategories->map(fn ($c) => [
                    'id'   => $c->id,
                    'name' => $c->name,
                    'items' => $c->items->map(fn ($i) => [
                        'id'           => $i->id,
                        'name'         => $i->name,
                        'description'  => $i->description,
                        'price'        => (float) $i->price,
                        'image_url'    => $i->image_url,
                        'is_available' => (bool) $i->is_available,
                    ]),
                ]),
            ],
        ]);
    }
}