<?php

namespace Tests\Unit;

use App\Models\BlockedSlot;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BlockedSlotModelTest extends TestCase
{
    use RefreshDatabase;

    // ==========================================
    // FACTORY & CREATION TESTS
    // ==========================================

    public function test_blocked_slot_can_be_created(): void
    {
        $blockedSlot = BlockedSlot::factory()->create([
            'reason' => 'Maintenance',
        ]);

        $this->assertDatabaseHas('blocked_slots', [
            'reason' => 'Maintenance',
        ]);
    }

    public function test_blocked_slot_has_fillable_attributes(): void
    {
        $date = Carbon::tomorrow();

        $blockedSlot = BlockedSlot::create([
            'date' => $date,
            'start_time' => '10:00',
            'end_time' => '11:00',
            'reason' => 'Team meeting',
        ]);

        $this->assertEquals('10:00', $blockedSlot->start_time);
        $this->assertEquals('11:00', $blockedSlot->end_time);
        $this->assertEquals('Team meeting', $blockedSlot->reason);
    }

    // ==========================================
    // ATTRIBUTE CASTING TESTS
    // ==========================================

    public function test_date_is_cast_to_date(): void
    {
        $blockedSlot = BlockedSlot::factory()->create([
            'date' => '2025-01-15',
        ]);

        $this->assertInstanceOf(Carbon::class, $blockedSlot->date);
        $this->assertTrue($blockedSlot->date->isStartOfDay());
    }

    public function test_start_time_is_stored_as_string(): void
    {
        $blockedSlot = BlockedSlot::factory()->create([
            'start_time' => '10:00',
        ]);

        $this->assertEquals('10:00', $blockedSlot->start_time);
    }

    public function test_end_time_is_stored_as_string(): void
    {
        $blockedSlot = BlockedSlot::factory()->create([
            'end_time' => '11:00',
        ]);

        $this->assertEquals('11:00', $blockedSlot->end_time);
    }

    // ==========================================
    // TIMESTAMP TESTS
    // ==========================================

    public function test_blocked_slot_has_timestamps(): void
    {
        $blockedSlot = BlockedSlot::factory()->create();

        $this->assertNotNull($blockedSlot->created_at);
        $this->assertNotNull($blockedSlot->updated_at);
    }

    // ==========================================
    // QUERY TESTS
    // ==========================================

    public function test_can_query_blocked_slots_by_date(): void
    {
        $tomorrow = Carbon::tomorrow();

        BlockedSlot::factory()->create([
            'date' => $tomorrow,
        ]);

        BlockedSlot::factory()->create([
            'date' => Carbon::tomorrow()->addDays(2),
        ]);

        $blockedForTomorrow = BlockedSlot::whereDate('date', $tomorrow)->get();

        $this->assertCount(1, $blockedForTomorrow);
    }

    public function test_can_query_blocked_slots_by_time_range(): void
    {
        $date = Carbon::tomorrow();

        BlockedSlot::factory()->create([
            'date' => $date,
            'start_time' => '09:00',
            'end_time' => '10:00',
        ]);

        BlockedSlot::factory()->create([
            'date' => $date,
            'start_time' => '14:00',
            'end_time' => '15:00',
        ]);

        // Find slots that include 9:30
        $slots = BlockedSlot::whereDate('date', $date)
            ->where('start_time', '<=', '09:30')
            ->where('end_time', '>', '09:30')
            ->get();

        $this->assertCount(1, $slots);
        $this->assertEquals('09:00', $slots->first()->start_time);
    }

    public function test_can_query_blocked_slots_with_null_reason(): void
    {
        BlockedSlot::factory()->create(['reason' => null]);
        BlockedSlot::factory()->create(['reason' => 'Maintenance']);

        $slotsWithNoReason = BlockedSlot::whereNull('reason')->get();

        $this->assertCount(1, $slotsWithNoReason);
    }

    // ==========================================
    // TIME COMPARISON TESTS
    // ==========================================

    public function test_time_comparison_works_correctly(): void
    {
        $date = Carbon::tomorrow();

        $blockedSlot = BlockedSlot::factory()->create([
            'date' => $date,
            'start_time' => '10:00',
            'end_time' => '12:00',
        ]);

        // 10:30 is within the range
        $this->assertTrue($blockedSlot->start_time <= '10:30');
        $this->assertTrue($blockedSlot->end_time > '10:30');

        // 12:00 is at the boundary (end time is exclusive)
        $this->assertFalse($blockedSlot->end_time > '12:00');
    }

    public function test_overlapping_blocked_slots_can_be_detected(): void
    {
        $date = Carbon::tomorrow();

        // Create first blocked slot 10:00-12:00
        BlockedSlot::factory()->create([
            'date' => $date,
            'start_time' => '10:00',
            'end_time' => '12:00',
        ]);

        // Check if 11:00-13:00 would overlap
        $overlapping = BlockedSlot::whereDate('date', $date)
            ->where(function ($query) {
                $query->where(function ($q) {
                    // Existing slot starts during new slot
                    $q->where('start_time', '>=', '11:00')
                      ->where('start_time', '<', '13:00');
                })->orWhere(function ($q) {
                    // Existing slot ends during new slot
                    $q->where('end_time', '>', '11:00')
                      ->where('end_time', '<=', '13:00');
                })->orWhere(function ($q) {
                    // Existing slot contains new slot
                    $q->where('start_time', '<=', '11:00')
                      ->where('end_time', '>=', '13:00');
                });
            })
            ->exists();

        $this->assertTrue($overlapping);
    }

    // ==========================================
    // REASON TESTS
    // ==========================================

    public function test_reason_can_contain_special_characters(): void
    {
        $blockedSlot = BlockedSlot::factory()->create([
            'reason' => 'Meeting: "Important" & urgent!',
        ]);

        $this->assertEquals('Meeting: "Important" & urgent!', $blockedSlot->reason);
    }

    public function test_reason_can_contain_unicode(): void
    {
        $blockedSlot = BlockedSlot::factory()->create([
            'reason' => 'Техническа поддръжка',
        ]);

        $this->assertEquals('Техническа поддръжка', $blockedSlot->reason);
    }
}
