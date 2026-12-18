<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        DB::statement('CREATE EXTENSION IF NOT EXISTS postgis');

        Schema::create('zones', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('type', 30); // subcity | sheger_town | city
            $t->foreignId('parent_zone_id')->nullable()->constrained('zones');
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });

        DB::statement('ALTER TABLE zones ADD COLUMN boundary geography(POLYGON, 4326)');
        DB::statement('CREATE INDEX zones_boundary_gist ON zones USING GIST (boundary)');
    }

    public function down(): void
    {
        Schema::dropIfExists('zones');
    }
};