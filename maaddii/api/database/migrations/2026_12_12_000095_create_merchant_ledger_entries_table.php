<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('merchant_ledger_entries', function (Blueprint $t) {
            $t->id();
            $t->foreignId('merchant_id')->constrained();
            $t->foreignId('order_id')->nullable()->constrained();
            $t->string('type', 30);              // 'sale' | 'commission' | 'refund' | 'adjustment'
            $t->string('beneficiary_type', 20);  // 'merchant' | 'platform'
            $t->unsignedBigInteger('beneficiary_id')->nullable(); // null for platform
            $t->decimal('amount', 12, 2);        // positive = credit, negative = debit
            $t->string('currency', 3)->default('ETB');
            $t->string('description', 255)->nullable();
            $t->foreignId('payout_id')->nullable(); // set when included in a payout batch
            $t->timestamp('paid_at')->nullable();
            $t->timestamps();

            // Idempotency: one entry per (order, type, beneficiary) — no double credit
            $t->unique(['order_id', 'type', 'beneficiary_type', 'beneficiary_id'], 'ledger_unique');
            $t->index(['merchant_id', 'payout_id']);
            $t->index(['beneficiary_type', 'beneficiary_id', 'paid_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('merchant_ledger_entries');
    }
};