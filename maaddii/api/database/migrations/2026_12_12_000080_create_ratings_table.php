<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('ratings', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->foreignId('rater_id')->constrained('users');
            $t->string('target_type', 20);           // 'merchant' | 'rider'
            $t->unsignedBigInteger('target_id');
            $t->smallInteger('stars');               // 1..5
            $t->text('comment')->nullable();
            $t->timestamps();

            $t->unique(['order_id', 'rater_id', 'target_type']);
            $t->index(['target_type', 'target_id']);
        });

        // Aggregate columns on merchants and riders
        Schema::table('merchants', function (Blueprint $t) {
            $t->decimal('rating_avg', 3, 2)->default(5.00);
            $t->unsignedInteger('rating_count')->default(0);
        });

        Schema::table('riders', function (Blueprint $t) {
            $t->unsignedInteger('rating_count')->default(0);
        });
    }

    public function down(): void
    {
        Schema::table('riders', fn (Blueprint $t) => $t->dropColumn('rating_count'));
        Schema::table('merchants', fn (Blueprint $t) => $t->dropColumn(['rating_avg', 'rating_count']));
        Schema::dropIfExists('ratings');
    }
};