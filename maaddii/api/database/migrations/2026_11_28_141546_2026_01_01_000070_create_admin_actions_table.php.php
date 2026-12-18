<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('admin_actions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('actor_id')->constrained('users');
            $t->string('action', 60);
            $t->string('target_type', 40);
            $t->unsignedBigInteger('target_id');
            $t->text('reason')->nullable();
            $t->jsonb('before')->nullable();
            $t->jsonb('after')->nullable();
            $t->string('ip', 45)->nullable();
            $t->string('user_agent')->nullable();
            $t->timestamp('created_at')->useCurrent();
            $t->index(['target_type', 'target_id']);
            $t->index(['actor_id', 'created_at']);
            $t->index('action');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_actions');
    }
};