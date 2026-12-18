<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('payment_webhook_events', function (Blueprint $t) {
            $t->id();
            $t->string('gateway', 30);
            $t->string('event_id', 120);                 // tx_ref or reference from payload
            $t->string('event_type', 60)->nullable();
            $t->jsonb('payload');
            $t->boolean('signature_valid')->default(false);
            $t->boolean('processed')->default(false);
            $t->text('processing_error')->nullable();
            $t->timestamps();

            $t->unique(['gateway', 'event_id']);
            $t->index('processed');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_webhook_events');
    }
};