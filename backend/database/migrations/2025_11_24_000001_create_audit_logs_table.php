<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->string('action'); // create, update, delete, login, logout
            $table->string('entity_type'); // User, Booking, BlockedSlot, etc.
            $table->unsignedBigInteger('entity_id')->nullable(); // ID of the affected entity
            $table->unsignedBigInteger('user_id')->nullable(); // ID of the user who performed the action
            $table->string('user_name')->nullable(); // Username for display purposes
            $table->text('details')->nullable(); // Additional details about the action
            $table->string('ip_address')->nullable(); // IP address of the user
            $table->timestamps();

            // Indexes for faster queries
            $table->index('action');
            $table->index('entity_type');
            $table->index('user_id');
            $table->index('created_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
    }
};
