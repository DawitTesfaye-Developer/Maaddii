<?php
namespace Database\Seeders;

use App\Modules\Identity\Models\User;
use App\Modules\Riders\Models\Rider;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class RiderSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::updateOrCreate(
            ['phone' => '+251922000100'],
            [
                'name'     => 'Yonas Demo',
                'email'    => 'rider@maaddii.et',
                'role'     => 'rider',
                'password' => Hash::make('ChangeMe!2026'),
            ]
        );

        $rider = Rider::updateOrCreate(
            ['user_id' => $user->id],
            [
                'vehicle_type'    => 'bicycle',
                'employment_type' => 'full_time',
                'is_available'    => false,
                'is_approved'     => true,
                'rating'          => 4.9,
            ]
        );

        DB::statement(
            'UPDATE riders SET current_location = ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography WHERE id = ?',
            [38.785, 8.995, $rider->id]
        );
    }
}