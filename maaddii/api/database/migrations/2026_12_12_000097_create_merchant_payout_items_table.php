<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('merchant_payout_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('payout_id')->constrained('merchant_payouts')->cascadeOnDelete();
            $t->foreignId('ledger_entry_id')->constrained('merchant_ledger_entries');
            $t->decimal('amount', 12, 2);
            $t->timestamps();

            $t->unique(['payout_id', 'ledger_entry_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('merchant_payout_items');
    }
};