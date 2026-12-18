<?php
namespace Database\Seeders;

use App\Modules\Identity\Models\User;
use App\Modules\Merchants\Models\Merchant;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class MerchantSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::updateOrCreate(
            ['phone' => '+251912345678'],
            [
                'name' => 'Habesha Kitchen Owner',
                'email' => 'merchant@maaddii.et',
                'role' => 'merchant',
                'password' => Hash::make('ChangeMe!2026'),
            ]
        );

        $bole = DB::table('zones')->where('name', 'Bole')->first();

        $merchant = Merchant::updateOrCreate(
            ['slug' => 'habesha-kitchen'],
            [
                'owner_user_id' => $user->id,
                'name' => 'Habesha Kitchen',
                'phone' => '+251912345678',
                'license_number' => 'LIC-HABESHA-001',
                'zone_id' => $bole?->id,
                'is_open' => true,
                'is_active' => true,
                'commission_rate' => 18.00,
                'min_order_amount' => 50.00,
                'avg_prep_minutes' => 20,
            ]
        );

        DB::statement(
            'UPDATE merchants SET location = ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography WHERE id = ?',
            [38.785, 8.995, $merchant->id]
        );
    }
}