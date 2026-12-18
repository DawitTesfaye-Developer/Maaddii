<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('riders', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $t->string('vehicle_type', 20)->default('bicycle');
            $t->string('employment_type', 20)->default('gig');
            $t->boolean('is_available')->default(false);
            $t->boolean('is_approved')->default(false);
            $t->foreignId('zone_id')->nullable()->constrained();
            $t->decimal('rating', 3, 2)->default(5.00);
            $t->timestamp('last_location_at')->nullable();
            $t->timestamps();
        });
        DB::statement('ALTER TABLE riders ADD COLUMN current_location geography(POINT, 4326)');
        DB::statement('CREATE INDEX riders_location_gist ON riders USING GIST (current_location)');
    }

    public function down(): void
    {
        Schema::dropIfExists('riders');
    }
};