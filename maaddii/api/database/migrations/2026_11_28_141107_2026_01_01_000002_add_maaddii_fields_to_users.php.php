<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
    Schema::table('users', function (Blueprint $t) {
        // Email is optional in Maaddii — phone is the login identity
        $t->string('email')->nullable()->change();
        $t->string('phone', 30)->nullable()->unique()->after('email');
        $t->string('role', 20)->default('customer')->after('phone');
        $t->string('password')->nullable()->change();
    });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->dropUnique(['phone']);
            $t->dropColumn(['phone', 'role']);
        });
    }
};