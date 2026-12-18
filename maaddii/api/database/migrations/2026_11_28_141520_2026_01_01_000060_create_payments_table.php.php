<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained();
            $t->string('gateway', 30);
            $t->string('gateway_reference', 120)->nullable();
            $t->string('idempotency_key', 120)->unique();
            $t->decimal('amount', 12, 2);
            $t->string('currency', 3)->default('ETB');
            $t->string('status', 20);
            $t->jsonb('gateway_response')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};