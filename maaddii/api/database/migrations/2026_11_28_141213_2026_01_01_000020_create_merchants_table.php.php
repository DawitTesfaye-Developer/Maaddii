<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('merchants', function (Blueprint $t) {
            $t->id();
            $t->foreignId('owner_user_id')->constrained('users');
            $t->string('name');
            $t->string('slug')->unique();
            $t->string('phone', 30);
            $t->string('license_number', 100)->nullable();
            $t->string('food_service_license', 100)->nullable();
            $t->text('description')->nullable();
            $t->string('cover_image_url')->nullable();
            $t->foreignId('zone_id')->nullable()->constrained();
            $t->boolean('is_open')->default(false);
            $t->boolean('is_active')->default(false);
            $t->decimal('commission_rate', 5, 2)->default(18.00);
            $t->decimal('min_order_amount', 12, 2)->default(50.00);
            $t->integer('avg_prep_minutes')->default(20);
            $t->timestamps();
        });
        DB::statement('ALTER TABLE merchants ADD COLUMN location geography(POINT, 4326)');
        DB::statement('CREATE INDEX merchants_location_gist ON merchants USING GIST (location)');
    }

    public function down(): void
    {
        Schema::dropIfExists('merchants');
    }
};