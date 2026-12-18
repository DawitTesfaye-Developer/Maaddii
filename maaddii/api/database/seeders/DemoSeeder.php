<?php

namespace Database\Seeders;

use App\Modules\Identity\Models\User;
use App\Modules\Merchants\Models\MenuCategory;
use App\Modules\Merchants\Models\MenuItem;
use App\Modules\Merchants\Models\Merchant;
use App\Modules\Orders\Models\Order;
use App\Modules\Orders\Models\OrderItem;
use App\Modules\Payments\Models\Payment;
use App\Modules\Riders\Models\Rider;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DemoSeeder extends Seeder
{
    public function run(): void
    {
        $bole = DB::table('zones')->where('name', 'Bole')->first();
        $kirkos = DB::table('zones')->where('name', 'Kirkos')->first();
        $bishoftu = DB::table('zones')->where('name', 'Bishoftu')->first();

        // Owners
        $owners = collect(['Abebe Bekele', 'Sara Mekonnen', 'Dawit Tadesse'])->map(function ($name, $i) {
            return User::updateOrCreate(
                ['phone' => '+25191100010' . $i],
                ['name' => $name, 'role' => 'merchant', 'password' => 'pass1234', 'email' => "owner{$i}@maaddii.et"]
            );
        });

        // Merchants
        $merchantSpecs = [
            ['name' => 'Habesha Kitchen', 'zone' => $bole->id, 'lat' => 8.995, 'lng' => 38.785],
            ['name' => 'Bole Burger', 'zone' => $bole->id, 'lat' => 9.005, 'lng' => 38.79],
            ['name' => 'Kirkos Pizza', 'zone' => $kirkos->id, 'lat' => 9.015, 'lng' => 38.755],
            ['name' => 'Bishoftu Grill', 'zone' => $bishoftu->id, 'lat' => 8.75, 'lng' => 38.98],
        ];

        $merchants = collect($merchantSpecs)->map(function ($s, $i) use ($owners) {
            $merchant = Merchant::updateOrCreate(
                ['slug' => Str::slug($s['name'])],
                [
                    'owner_user_id' => $owners[$i % $owners->count()]->id,
                    'name' => $s['name'],
                    'phone' => '+2519111111' . $i,
                    'license_number' => 'LIC-' . strtoupper(Str::random(6)),
                    'zone_id' => $s['zone'],
                    'is_open' => true,
                    'is_active' => true,
                    'commission_rate' => 18.00,
                    'min_order_amount' => 50.00,
                    'avg_prep_minutes' => 20,
                ]
            );
            DB::statement(
                'UPDATE merchants SET location = ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography WHERE id = ?',
                [$s['lng'], $s['lat'], $merchant->id]
            );

            $category = MenuCategory::create(['merchant_id' => $merchant->id, 'name' => 'Mains']);
            foreach (['Doro Wat' => 220, 'Tibs' => 260, 'Shiro' => 140] as $name => $price) {
                MenuItem::create([
                    'menu_category_id' => $category->id,
                    'name' => $name, 'price' => $price, 'is_available' => true,
                ]);
            }
            return $merchant;
        });

        // Riders
        $riderNames = ['Yonas A.', 'Hanna G.', 'Samuel T.', 'Meseret B.', 'Kalkidan W.'];
        $riders = collect($riderNames)->map(function ($name, $i) {
            $u = User::updateOrCreate(
                ['phone' => '+25192200010' . $i],
                ['name' => $name, 'role' => 'rider', 'password' => 'pass1234', 'email' => "rider{$i}@maaddii.et"]
            );
            $r = Rider::updateOrCreate(
                ['user_id' => $u->id],
                [
                    'vehicle_type' => $i % 2 === 0 ? 'bicycle' : 'motorbike',
                    'employment_type' => $i < 2 ? 'full_time' : 'gig',
                    'is_available' => true, 'is_approved' => true,
                    'rating' => 4.5 + ($i / 10),
                ]
            );
            DB::statement(
                'UPDATE riders SET current_location = ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography WHERE id = ?',
                [38.78 + ($i * 0.01), 9.0 + ($i * 0.005), $r->id]
            );
            return $r;
        });

        // Customers
        $customerPhones = [
            '+251900760914',
            '+251900000001',
            '+251900000002',
            '+251900000003',
            '+251900000004',
            '+251900000005',
            '+251900000006',
            '+251900000007',
            '+251900000008',
            '+251900000009',
        ];

        $customers = collect($customerPhones)->map(function ($phone, $i) {
            return User::updateOrCreate(
                ['phone' => $phone],
                [
                    'name' => 'Customer ' . $i,
                    'email' => "customer{$i}@demo.maaddii.et",
                    'role' => 'customer',
                    'password' => 'Dawit0900.!',
                ]
            );
        });

        // Orders
        $statuses = ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'rider_assigned',
                     'picked_up', 'delivered', 'completed', 'cancelled'];
                     
        foreach (range(1, 40) as $n) {
            $merchant = $merchants->random();
            $customer = $customers->random();
            $status = $statuses[array_rand($statuses)];
            $riderId = in_array($status, ['rider_assigned', 'picked_up', 'delivered', 'completed'])
                ? $riders->random()->id : null;
            $subtotal = rand(100, 600);
            $deliveryFee = 35 + rand(0, 40);
            
            $order = Order::create([
                'order_number' => 'MA-' . strtoupper(Str::random(8)),
                'customer_id' => $customer->id,
                'merchant_id' => $merchant->id,
                'rider_id' => $riderId,
                'zone_id' => $merchant->zone_id,
                'status' => $status,
                'subtotal' => $subtotal,
                'delivery_fee' => $deliveryFee,
                'service_fee' => 0,
                'discount' => 0,
                'total' => $subtotal + $deliveryFee,
                'payment_method' => $n % 3 === 0 ? 'cash' : 'telebirr',
                'payment_status' => in_array($status, ['delivered', 'completed']) ? 'success' : 'pending',
                'delivery_address_snapshot' => [
                    'landmark' => 'Near Bole Medhanialem',
                    'delivery_notes' => 'Blue gate, 3rd floor',
                    'lat' => 9.0, 'lng' => 38.78,
                ],
                'delivered_at' => in_array($status, ['delivered', 'completed']) ? now()->subHours(rand(1, 72)) : null,
            ]);

            OrderItem::create([
                'order_id' => $order->id,
                'name_snapshot' => 'Menu Item',
                'unit_price' => 200, 'quantity' => 1, 'line_total' => 200,
            ]);

            $order->statusEvents()->create([
                'from_status' => null, 'to_status' => $status,
                'actor_type' => 'system', 'metadata' => ['seeded' => true],
            ]);

            Payment::create([
                'order_id' => $order->id,
                'gateway' => $order->payment_method,
                'idempotency_key' => 'seed-' . Str::uuid(),
                'amount' => $order->total,
                'status' => $order->payment_status === 'success' ? 'success' : 'pending',
            ]);

            DB::table('orders')->where('id', $order->id)->update([
                'created_at' => now()->subHours(rand(1, 72)),
                'updated_at' => now(),
            ]);
        }

        $this->command->info('Demo data seeded: 4 merchants, 5 riders, 10 customers, 40 orders.');
    }
}