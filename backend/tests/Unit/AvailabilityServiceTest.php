<?php

namespace Tests\Unit;

use App\Services\AvailabilityService;
use App\Models\Booking;
use App\Models\BlockedSlot;
use App\Exceptions\BookingConflictException;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AvailabilityServiceTest extends TestCase
{
    use RefreshDatabase;

    protected AvailabilityService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new AvailabilityService();
    }

    // ==========================================
    // getHourlySlots() TESTS
    // ==========================================

    public function test_get_hourly_slots_returns_correct_number_of_slots(): void
    {
        $date = Carbon::today();
        $slots = $this->service->getHourlySlots($date);

        // 8:30, 9:00, 9:30, 10:00, 10:30, 11:00, 11:30, 12:00, 12:30,
        // 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00, 16:30, 17:00, 17:30, 18:00
        // = 20 slots
        $this->assertCount(20, $slots);
    }

    public function test_get_hourly_slots_starts_at_8_30(): void
    {
        $date = Carbon::today();
        $slots = $this->service->getHourlySlots($date);

        $this->assertEquals('08:30', $slots[0]['time']);
    }

    public function test_get_hourly_slots_ends_at_18_00(): void
    {
        $date = Carbon::today();
        $slots = $this->service->getHourlySlots($date);

        $this->assertEquals('18:00', end($slots)['time']);
    }

    public function test_get_hourly_slots_uses_30_minute_intervals(): void
    {
        $date = Carbon::today();
        $slots = $this->service->getHourlySlots($date);

        // Check that all times are either :00 or :30
        foreach ($slots as $slot) {
            $minute = substr($slot['time'], 3, 2);
            $this->assertContains($minute, ['00', '30']);
        }
    }

    public function test_get_hourly_slots_contains_required_keys(): void
    {
        $date = Carbon::today();
        $slots = $this->service->getHourlySlots($date);

        foreach ($slots as $slot) {
            $this->assertArrayHasKey('hour', $slot);
            $this->assertArrayHasKey('time', $slot);
            $this->assertArrayHasKey('datetime', $slot);
        }
    }

    public function test_get_hourly_slots_accepts_string_date(): void
    {
        $slots = $this->service->getHourlySlots('2025-01-15');

        $this->assertCount(20, $slots);
        $this->assertStringContains('2025-01-15', $slots[0]['datetime']);
    }

    // ==========================================
    // checkAvailability() TESTS
    // ==========================================

    public function test_check_availability_marks_free_slots_correctly(): void
    {
        $date = Carbon::tomorrow();
        $slots = $this->service->checkAvailability($date);

        // All slots should be free when no bookings exist
        foreach ($slots as $slot) {
            $this->assertEquals('свободен', $slot['status']);
            $this->assertNull($slot['booking']);
        }
    }

    public function test_check_availability_marks_booked_slots_correctly(): void
    {
        $date = Carbon::tomorrow();

        // Create a booking at 10:00-10:30
        Booking::factory()->create([
            'start_time' => $date->copy()->setTime(10, 0),
            'end_time' => $date->copy()->setTime(10, 30),
            'user_name' => 'Test User',
        ]);

        $slots = $this->service->checkAvailability($date);

        // Find the 10:00 slot
        $slot10 = collect($slots)->firstWhere('time', '10:00');

        $this->assertEquals('резервиран', $slot10['status']);
        $this->assertEquals('Test User', $slot10['booking']['user_name']);
    }

    public function test_check_availability_marks_blocked_slots_correctly(): void
    {
        $date = Carbon::tomorrow();

        // Create a blocked slot
        BlockedSlot::factory()->create([
            'date' => $date->format('Y-m-d'),
            'start_time' => '10:00',
            'end_time' => '11:00',
            'reason' => 'Maintenance',
        ]);

        $slots = $this->service->checkAvailability($date);

        // Find the 10:00 and 10:30 slots
        $slot10 = collect($slots)->firstWhere('time', '10:00');
        $slot1030 = collect($slots)->firstWhere('time', '10:30');

        $this->assertEquals('блокиран', $slot10['status']);
        $this->assertEquals('Maintenance', $slot10['blocked_reason']);
        $this->assertEquals('блокиран', $slot1030['status']);
    }

    public function test_check_availability_multi_slot_booking_marks_all_slots(): void
    {
        $date = Carbon::tomorrow();

        // Create a 2-hour booking
        Booking::factory()->create([
            'start_time' => $date->copy()->setTime(10, 0),
            'end_time' => $date->copy()->setTime(12, 0),
            'user_name' => 'Long Meeting',
        ]);

        $slots = $this->service->checkAvailability($date);

        // Slots 10:00, 10:30, 11:00, 11:30 should be reserved
        $bookedTimes = ['10:00', '10:30', '11:00', '11:30'];
        foreach ($bookedTimes as $time) {
            $slot = collect($slots)->firstWhere('time', $time);
            $this->assertEquals('резервиран', $slot['status'], "Slot at {$time} should be booked");
        }

        // 12:00 should be free (booking ends at 12:00, so that slot is available)
        $slot12 = collect($slots)->firstWhere('time', '12:00');
        $this->assertEquals('свободен', $slot12['status']);
    }

    // ==========================================
    // isSlotBlocked() TESTS
    // ==========================================

    public function test_is_slot_blocked_returns_true_for_blocked_slot(): void
    {
        $date = Carbon::tomorrow();

        BlockedSlot::factory()->create([
            'date' => $date->format('Y-m-d'),
            'start_time' => '10:00',
            'end_time' => '11:00',
        ]);

        $datetime = $date->copy()->setTime(10, 0);
        $this->assertTrue($this->service->isSlotBlocked($datetime));
    }

    public function test_is_slot_blocked_returns_false_for_free_slot(): void
    {
        $date = Carbon::tomorrow();
        $datetime = $date->copy()->setTime(10, 0);

        $this->assertFalse($this->service->isSlotBlocked($datetime));
    }

    public function test_is_slot_blocked_returns_false_for_slot_outside_blocked_range(): void
    {
        $date = Carbon::tomorrow();

        BlockedSlot::factory()->create([
            'date' => $date->format('Y-m-d'),
            'start_time' => '10:00',
            'end_time' => '11:00',
        ]);

        // 11:00 should NOT be blocked (end time is exclusive)
        $datetime = $date->copy()->setTime(11, 0);
        $this->assertFalse($this->service->isSlotBlocked($datetime));
    }

    // ==========================================
    // isSlotBooked() TESTS
    // ==========================================

    public function test_is_slot_booked_returns_true_for_booked_slot(): void
    {
        $date = Carbon::tomorrow();

        Booking::factory()->create([
            'start_time' => $date->copy()->setTime(10, 0),
            'end_time' => $date->copy()->setTime(10, 30),
        ]);

        $datetime = $date->copy()->setTime(10, 0);
        $this->assertTrue($this->service->isSlotBooked($datetime));
    }

    public function test_is_slot_booked_returns_false_for_free_slot(): void
    {
        $date = Carbon::tomorrow();
        $datetime = $date->copy()->setTime(10, 0);

        $this->assertFalse($this->service->isSlotBooked($datetime));
    }

    public function test_is_slot_booked_excludes_specified_booking(): void
    {
        $date = Carbon::tomorrow();

        $booking = Booking::factory()->create([
            'start_time' => $date->copy()->setTime(10, 0),
            'end_time' => $date->copy()->setTime(10, 30),
        ]);

        $datetime = $date->copy()->setTime(10, 0);

        // Without exclusion
        $this->assertTrue($this->service->isSlotBooked($datetime));

        // With exclusion
        $this->assertFalse($this->service->isSlotBooked($datetime, $booking->id));
    }

    public function test_is_slot_booked_returns_false_for_adjacent_slot(): void
    {
        $date = Carbon::tomorrow();

        Booking::factory()->create([
            'start_time' => $date->copy()->setTime(10, 0),
            'end_time' => $date->copy()->setTime(10, 30),
        ]);

        // 10:30 should NOT be booked (booking ends at 10:30)
        $datetime = $date->copy()->setTime(10, 30);
        $this->assertFalse($this->service->isSlotBooked($datetime));
    }

    // ==========================================
    // canBook() TESTS
    // ==========================================

    public function test_can_book_returns_true_for_valid_slot(): void
    {
        $datetime = $this->getNextWeekdayAt(10, 0);
        $result = $this->service->canBook($datetime);

        $this->assertTrue($result['can_book']);
        $this->assertNull($result['reason']);
    }

    public function test_can_book_returns_false_for_past_date(): void
    {
        $datetime = Carbon::yesterday()->setTime(10, 0);
        $result = $this->service->canBook($datetime);

        $this->assertFalse($result['can_book']);
        $this->assertStringContains('миналото', $result['reason']);
    }

    public function test_can_book_returns_false_for_weekend(): void
    {
        $saturday = Carbon::now()->next(Carbon::SATURDAY)->setTime(10, 0);
        $result = $this->service->canBook($saturday);

        $this->assertFalse($result['can_book']);
        $this->assertStringContains('уикенд', $result['reason']);
    }

    public function test_can_book_returns_false_for_before_working_hours(): void
    {
        $datetime = $this->getNextWeekdayAt(8, 0);
        $result = $this->service->canBook($datetime);

        $this->assertFalse($result['can_book']);
        $this->assertStringContains('работно време', $result['reason']);
    }

    public function test_can_book_returns_false_for_after_working_hours(): void
    {
        $datetime = $this->getNextWeekdayAt(18, 30);
        $result = $this->service->canBook($datetime);

        $this->assertFalse($result['can_book']);
    }

    public function test_can_book_returns_false_for_invalid_minutes(): void
    {
        $datetime = $this->getNextWeekdayAt(10, 15);
        $result = $this->service->canBook($datetime);

        $this->assertFalse($result['can_book']);
        $this->assertStringContains('30-минутни', $result['reason']);
    }

    public function test_can_book_returns_false_for_blocked_slot(): void
    {
        $date = $this->getNextWeekdayAt(10, 0);

        BlockedSlot::factory()->create([
            'date' => $date->format('Y-m-d'),
            'start_time' => '10:00',
            'end_time' => '11:00',
        ]);

        $result = $this->service->canBook($date);

        $this->assertFalse($result['can_book']);
        $this->assertStringContains('блокиран', $result['reason']);
    }

    public function test_can_book_returns_false_for_already_booked_slot(): void
    {
        $date = $this->getNextWeekdayAt(10, 0);

        Booking::factory()->create([
            'start_time' => $date,
            'end_time' => $date->copy()->addMinutes(30),
        ]);

        $result = $this->service->canBook($date);

        $this->assertFalse($result['can_book']);
        $this->assertStringContains('резервиран', $result['reason']);
    }

    // ==========================================
    // createBookingWithLock() TESTS
    // ==========================================

    public function test_create_booking_with_lock_creates_booking(): void
    {
        $startTime = $this->getNextWeekdayAt(10, 0);
        $endTime = $startTime->copy()->addMinutes(30);

        $booking = $this->service->createBookingWithLock($startTime, $endTime, 'Test User');

        $this->assertDatabaseHas('bookings', [
            'user_name' => 'Test User',
        ]);
        $this->assertEquals('Test User', $booking->user_name);
    }

    public function test_create_booking_with_lock_throws_exception_on_conflict(): void
    {
        $startTime = $this->getNextWeekdayAt(10, 0);
        $endTime = $startTime->copy()->addMinutes(30);

        // Create existing booking
        Booking::factory()->create([
            'start_time' => $startTime,
            'end_time' => $endTime,
        ]);

        $this->expectException(BookingConflictException::class);
        $this->service->createBookingWithLock($startTime, $endTime, 'New User');
    }

    public function test_create_booking_with_lock_stores_invitee_emails(): void
    {
        $startTime = $this->getNextWeekdayAt(10, 0);
        $endTime = $startTime->copy()->addMinutes(30);
        $emails = ['test1@example.com', 'test2@example.com'];

        $booking = $this->service->createBookingWithLock($startTime, $endTime, 'Test User', $emails);

        $this->assertEquals($emails, $booking->invitee_emails);
    }

    // ==========================================
    // updateBookingWithLock() TESTS
    // ==========================================

    public function test_update_booking_with_lock_updates_time(): void
    {
        $startTime = $this->getNextWeekdayAt(10, 0);
        $endTime = $startTime->copy()->addMinutes(30);

        $booking = Booking::factory()->create([
            'start_time' => $startTime,
            'end_time' => $endTime,
            'user_name' => 'Original User',
        ]);

        $newStartTime = $this->getNextWeekdayAt(11, 0);
        $newEndTime = $newStartTime->copy()->addMinutes(30);

        $updated = $this->service->updateBookingWithLock($booking, $newStartTime, $newEndTime, null);

        $this->assertEquals($newStartTime->format('H:i'), $updated->start_time->format('H:i'));
    }

    public function test_update_booking_with_lock_updates_user_name(): void
    {
        $startTime = $this->getNextWeekdayAt(10, 0);

        $booking = Booking::factory()->create([
            'start_time' => $startTime,
            'end_time' => $startTime->copy()->addMinutes(30),
            'user_name' => 'Original User',
        ]);

        $updated = $this->service->updateBookingWithLock($booking, null, null, 'New User');

        $this->assertEquals('New User', $updated->user_name);
    }

    public function test_update_booking_with_lock_throws_exception_on_conflict(): void
    {
        $startTime1 = $this->getNextWeekdayAt(10, 0);
        $startTime2 = $this->getNextWeekdayAt(11, 0);

        // Create two bookings
        $booking1 = Booking::factory()->create([
            'start_time' => $startTime1,
            'end_time' => $startTime1->copy()->addMinutes(30),
        ]);

        Booking::factory()->create([
            'start_time' => $startTime2,
            'end_time' => $startTime2->copy()->addMinutes(30),
        ]);

        // Try to move booking1 to conflict with booking2
        $this->expectException(BookingConflictException::class);
        $this->service->updateBookingWithLock($booking1, $startTime2, $startTime2->copy()->addMinutes(30), null);
    }

    // ==========================================
    // HELPER METHODS
    // ==========================================

    protected function getNextWeekdayAt(int $hour, int $minute): Carbon
    {
        $date = Carbon::tomorrow();
        while ($date->isWeekend()) {
            $date->addDay();
        }
        return $date->setTime($hour, $minute, 0);
    }

    protected function assertStringContains(string $needle, string $haystack): void
    {
        $this->assertTrue(
            str_contains($haystack, $needle),
            "Failed asserting that '{$haystack}' contains '{$needle}'"
        );
    }
}
