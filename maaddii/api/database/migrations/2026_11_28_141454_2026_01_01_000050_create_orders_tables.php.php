<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $t) {
            $t->id();
            $t->string('order_number', 20)->unique();
            $t->foreignId('customer_id')->constrained('users');
            $t->foreignId('merchant_id')->constrained();
            $t->foreignId('rider_id')->nullable()->constrained();
            $t->foreignId('zone_id')->nullable()->constrained();
            $t->string('status', 30)->default('pending');
            $t->decimal('subtotal', 12, 2);
            $t->decimal('delivery_fee', 12, 2);
            $t->decimal('service_fee', 12, 2)->default(0);
            $t->decimal('discount', 12, 2)->default(0);
            $t->decimal('total', 12, 2);
            $t->string('payment_method', 30);
            $t->string('payment_status', 20)->default('unpaid');
            $t->jsonb('delivery_address_snapshot');
            $t->timestamp('confirmed_at')->nullable();
            $t->timestamp('delivered_at')->nullable();
            $t->timestamp('cancelled_at')->nullable();
            $t->text('cancellation_reason')->nullable();
            $t->timestamps();
            $t->index(['customer_id', 'created_at']);
            $t->index(['merchant_id', 'status']);
            $t->index(['rider_id', 'status']);
        });

        Schema::create('order_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->foreignId('menu_item_id')->nullable()->constrained();
            $t->string('name_snapshot');
            $t->decimal('unit_price', 12, 2);
            $t->integer('quantity');
            $t->decimal('line_total', 12, 2);
            $t->timestamps();
        });

        Schema::create('order_status_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->string('from_status', 30)->nullable();
            $t->string('to_status', 30);
            $t->string('actor_type', 20)->nullable();
            $t->unsignedBigInteger('actor_id')->nullable();
            $t->jsonb('metadata')->nullable();
            $t->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_status_events');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
    }
};