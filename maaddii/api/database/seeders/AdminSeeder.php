<?php
namespace Database\Seeders;

use App\Modules\Identity\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['phone' => '+251911000001'], // ✅ Fixed phone number
            [
                'name' => 'Maaddii Admin',
                'email' => 'admin@maaddii.et',
                'role' => 'admin',
                'password' => env('ADMIN_SEED_PASSWORD', 'ChangeMe!2026'), // ✅ No Hash::make()
            ]
        );
    }
}