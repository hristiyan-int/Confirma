<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Adds indexes for frequently queried columns to improve query performance.
     */
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->index('start_time', 'idx_bookings_start_time');
            $table->index('end_time', 'idx_bookings_end_time');
        });

        Schema::table('blocked_slots', function (Blueprint $table) {
            $table->index('date', 'idx_blocked_slots_date');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex('idx_bookings_start_time');
            $table->dropIndex('idx_bookings_end_time');
        });

        Schema::table('blocked_slots', function (Blueprint $table) {
            $table->dropIndex('idx_blocked_slots_date');
        });
    }
};
