<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('addresses', function (Blueprint $t) {
            $t->boolean('is_default')->default(false)->after('label');
            $t->index(['user_id', 'is_default']);
        });
    }
    public function down(): void
    {
        Schema::table('addresses', function (Blueprint $t) {
            $t->dropIndex(['user_id', 'is_default']);
            $t->dropColumn('is_default');
        });
    }
};