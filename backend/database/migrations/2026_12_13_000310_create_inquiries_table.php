<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('inquiries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_id')->constrained()->cascadeOnDelete();
            $table->foreignId('sender_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('recipient_id')->constrained('users')->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('email');
            $table->string('phone', 30)->nullable();
            $table->text('message');
            $table->enum('channel', ['form', 'whatsapp', 'phone_reveal'])->default('form');
            $table->enum('status', ['new', 'contacted', 'qualified', 'closed'])->default('new');
            $table->timestamp('read_at')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();

            $table->index(['recipient_id', 'status', 'created_at'], 'idx_inq_inbox');
            $table->index(['property_id', 'created_at'], 'idx_inq_property');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inquiries');
    }
};
