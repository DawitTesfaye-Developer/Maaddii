<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('addresses', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('label', 50)->nullable();
            $t->string('edas_address_id', 100)->nullable();
            $t->text('formatted_address')->nullable();
            $t->string('landmark');
            $t->text('delivery_notes')->nullable();
            $t->foreignId('zone_id')->nullable()->constrained();
            $t->timestamps();
        });
        DB::statement('ALTER TABLE addresses ADD COLUMN location geography(POINT, 4326) NOT NULL');
        DB::statement('CREATE INDEX addresses_location_gist ON addresses USING GIST (location)');
    }

    public function down(): void
    {
        Schema::dropIfExists('addresses');
    }
};