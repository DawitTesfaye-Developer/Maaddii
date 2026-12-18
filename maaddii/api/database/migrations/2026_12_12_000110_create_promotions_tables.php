<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('promotions', function (Blueprint $t) {
            $t->id();
            $t->string('code', 50)->unique();
            $t->string('description', 255)->nullable();
            $t->string('type', 20)->default('percentage'); // 'percentage' | 'fixed'
            $t->decimal('value', 12, 2);                   // 10 (for 10%) or 50 (for 50 ETB)
            $t->decimal('min_order_amount', 12, 2)->default(0);
            $t->decimal('max_discount', 12, 2)->nullable(); // Cap for percentage discounts
            $t->timestamp('expires_at')->nullable();
            $t->integer('usage_limit')->nullable();         // Total times it can be used
            $t->integer('usage_count')->default(0);
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });

        // Link orders to promotions
        Schema::table('orders', function (Blueprint $t) {
            $t->foreignId('promotion_id')->nullable()->constrained()->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $t) {
            $t->dropConstrainedForeignId('promotion_id');
        });
        Schema::dropIfExists('promotions');
    }
};