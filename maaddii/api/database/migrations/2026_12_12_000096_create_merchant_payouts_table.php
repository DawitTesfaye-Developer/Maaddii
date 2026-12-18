<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('merchant_payouts', function (Blueprint $t) {
            $t->id();
            $t->string('payout_number', 40)->unique();   // PO-YYYYMMDD-XXXX
            $t->foreignId('merchant_id')->constrained();
            $t->date('period_start');
            $t->date('period_end');
            $t->decimal('gross_amount', 12, 2);          // sum of order totals
            $t->decimal('commission_amount', 12, 2);     // platform's share
            $t->decimal('net_amount', 12, 2);            // what merchant receives
            $t->string('status', 20)->default('pending'); // pending|processing|paid|failed|cancelled
            $t->string('driver', 30)->default('manual'); // manual|chapa_transfer
            $t->string('reference', 120)->nullable();    // external reference from driver
            $t->text('failure_reason')->nullable();
            $t->foreignId('created_by')->nullable()->constrained('users');
            $t->foreignId('approved_by')->nullable()->constrained('users');
            $t->timestamp('approved_at')->nullable();
            $t->timestamp('paid_at')->nullable();
            $t->timestamps();

            $t->index(['merchant_id', 'status']);
            $t->index(['status', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('merchant_payouts');
    }
};