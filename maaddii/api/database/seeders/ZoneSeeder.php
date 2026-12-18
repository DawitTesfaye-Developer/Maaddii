<?php
namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ZoneSeeder extends Seeder
{
    public function run(): void
    {
        // Simplified polygons for the pilot zones. In production, replace with real woreda boundaries.
        $zones = [
            ['name' => 'Bole', 'type' => 'subcity', 'wkt' => 'POLYGON((38.72 8.95, 38.82 8.95, 38.82 9.05, 38.72 9.05, 38.72 8.95))'],
            ['name' => 'Kirkos', 'type' => 'subcity', 'wkt' => 'POLYGON((38.72 9.00, 38.78 9.00, 38.78 9.05, 38.72 9.05, 38.72 9.00))'],
            ['name' => 'Arada', 'type' => 'subcity', 'wkt' => 'POLYGON((38.74 9.03, 38.78 9.03, 38.78 9.06, 38.74 9.06, 38.74 9.03))'],
            ['name' => 'Bishoftu', 'type' => 'city', 'wkt' => 'POLYGON((38.95 8.72, 39.02 8.72, 39.02 8.78, 38.95 8.78, 38.95 8.72))'],
            ['name' => 'Sebeta', 'type' => 'sheger_town', 'wkt' => 'POLYGON((38.60 8.90, 38.68 8.90, 38.68 8.96, 38.60 8.96, 38.60 8.90))'],
            ['name' => 'Burayu', 'type' => 'sheger_town', 'wkt' => 'POLYGON((38.66 9.02, 38.72 9.02, 38.72 9.06, 38.66 9.06, 38.66 9.02))'],
        ];

        foreach ($zones as $z) {
            DB::table('zones')->updateOrInsert(
                ['name' => $z['name']],
                [
                    'type' => $z['type'],
                    'is_active' => true,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
            $id = DB::table('zones')->where('name', $z['name'])->value('id');
            DB::statement('UPDATE zones SET boundary = ST_GeogFromText(?) WHERE id = ?', ["SRID=4326;{$z['wkt']}", $id]);
        }
    }
}