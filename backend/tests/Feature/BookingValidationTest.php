<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\Booking;
use App\Models\BlockedSlot;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Carbon\Carbon;
use PHPUnit\Framework\Attributes\Test;

class BookingValidationTest extends TestCase
{
    use RefreshDatabase;

    protected string $webhookToken = 'test-webhook-token';

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.n8n.webhook_token' => $this->webhookToken]);
    }

    /**
     * Helper to get a valid future weekday datetime
     */
    private function getNextWeekdayAt(int $hour, int $minute = 0): Carbon
    {
        $date = Carbon::now()->addDay();

        // Skip to next weekday if weekend
        while ($date->isWeekend()) {
            $date->addDay();
        }

        return $date->setTime($hour, $minute, 0);
    }

    /**
     * Helper to create booking request
     */
    private function createBookingRequest(array $overrides = []): array
    {
        $startTime = $this->getNextWeekdayAt(10, 0);

        return array_merge([
            'start_time' => $startTime->format('Y-m-d H:i:s'),
            'end_time' => $startTime->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Иван Петров',
        ], $overrides);
    }

    /**
     * Helper to post booking with authentication
     */
    private function postBooking(array $data): \Illuminate\Testing\TestResponse
    {
        return $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);
    }

    /**
     * Helper to delete booking with authentication
     */
    private function deleteBooking(int $id): \Illuminate\Testing\TestResponse
    {
        return $this->deleteJson("/api/bookings/{$id}", [], [
            'X-Webhook-Token' => $this->webhookToken,
        ]);
    }

    // ============================================
    // PAST DATE VALIDATION TESTS
    // ============================================

    #[Test]
    public function it_rejects_booking_with_past_date()
    {
        $pastDate = Carbon::now()->subDays(3)->setTime(10, 0, 0);

        // Skip if past date falls on weekend
        while ($pastDate->isWeekend()) {
            $pastDate->subDay();
        }

        $response = $this->postBooking([
            'start_time' => $pastDate->format('Y-m-d H:i:s'),
            'end_time' => $pastDate->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['start_time']);
    }

    #[Test]
    public function it_rejects_booking_for_yesterday()
    {
        $yesterday = Carbon::yesterday()->setTime(14, 0, 0);

        // Skip if yesterday is weekend
        if ($yesterday->isWeekend()) {
            $this->markTestSkipped('Yesterday is a weekend');
        }

        $response = $this->postBooking([
            'start_time' => $yesterday->format('Y-m-d H:i:s'),
            'end_time' => $yesterday->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(422);
    }

    // ============================================
    // PAST TIME TODAY VALIDATION TESTS
    // ============================================

    #[Test]
    public function it_rejects_booking_for_past_time_today()
    {
        $today = Carbon::today();

        // Skip if today is weekend
        if ($today->isWeekend()) {
            $this->markTestSkipped('Today is a weekend');
        }

        // Use a time that's definitely in the past (early morning)
        $pastTime = Carbon::today()->setTime(8, 30, 0);

        // Only run if current time is after 8:30
        if (Carbon::now()->lt($pastTime)) {
            $this->markTestSkipped('Current time is before 8:30 AM');
        }

        $response = $this->postBooking( [
            'start_time' => $pastTime->format('Y-m-d H:i:s'),
            'end_time' => $pastTime->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(422);
    }

    #[Test]
    public function it_accepts_booking_for_future_time_today()
    {
        $today = Carbon::today();

        // Skip if today is weekend
        if ($today->isWeekend()) {
            $this->markTestSkipped('Today is a weekend');
        }

        // Use a time that's definitely in the future (end of day)
        $futureTime = Carbon::today()->setTime(17, 30, 0);

        // Only run if current time is before 17:30
        if (Carbon::now()->gte($futureTime)) {
            $this->markTestSkipped('Current time is after 17:30');
        }

        $response = $this->postBooking( [
            'start_time' => $futureTime->format('Y-m-d H:i:s'),
            'end_time' => $futureTime->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(201);
    }

    // ============================================
    // WEEKEND VALIDATION TESTS
    // ============================================

    #[Test]
    public function it_rejects_booking_on_saturday()
    {
        $saturday = Carbon::now()->next(Carbon::SATURDAY)->setTime(10, 0, 0);

        $response = $this->postBooking( [
            'start_time' => $saturday->format('Y-m-d H:i:s'),
            'end_time' => $saturday->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['start_time']);
    }

    #[Test]
    public function it_rejects_booking_on_sunday()
    {
        $sunday = Carbon::now()->next(Carbon::SUNDAY)->setTime(10, 0, 0);

        $response = $this->postBooking( [
            'start_time' => $sunday->format('Y-m-d H:i:s'),
            'end_time' => $sunday->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['start_time']);
    }

    #[Test]
    public function it_accepts_booking_on_weekday()
    {
        $weekday = $this->getNextWeekdayAt(10, 0);

        $response = $this->postBooking( [
            'start_time' => $weekday->format('Y-m-d H:i:s'),
            'end_time' => $weekday->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(201);
    }

    // ============================================
    // NAME VALIDATION TESTS
    // ============================================

    #[Test]
    public function it_rejects_name_with_less_than_2_characters()
    {
        $response = $this->postBooking( $this->createBookingRequest([
            'user_name' => 'X',
        ]));

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['user_name']);
    }

    #[Test]
    public function it_rejects_name_with_numbers()
    {
        $response = $this->postBooking( $this->createBookingRequest([
            'user_name' => 'John123',
        ]));

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['user_name']);
    }

    #[Test]
    public function it_rejects_name_with_special_characters()
    {
        $response = $this->postBooking( $this->createBookingRequest([
            'user_name' => 'Test@User',
        ]));

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['user_name']);
    }

    #[Test]
    public function it_accepts_cyrillic_names()
    {
        $response = $this->postBooking( $this->createBookingRequest([
            'user_name' => 'Иван Петров',
        ]));

        $response->assertStatus(201);
    }

    #[Test]
    public function it_accepts_names_with_hyphens()
    {
        $response = $this->postBooking( $this->createBookingRequest([
            'user_name' => 'Jean-Pierre',
        ]));

        $response->assertStatus(201);
    }

    #[Test]
    public function it_accepts_names_with_spaces()
    {
        $response = $this->postBooking( $this->createBookingRequest([
            'user_name' => 'John Smith',
        ]));

        $response->assertStatus(201);
    }

    #[Test]
    public function it_rejects_empty_name()
    {
        $response = $this->postBooking( $this->createBookingRequest([
            'user_name' => '',
        ]));

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['user_name']);
    }

    #[Test]
    public function it_rejects_name_with_only_spaces()
    {
        $response = $this->postBooking( $this->createBookingRequest([
            'user_name' => '   ',
        ]));

        $response->assertStatus(422);
    }

    // ============================================
    // WORKING HOURS VALIDATION TESTS
    // ============================================

    #[Test]
    public function it_rejects_booking_before_working_hours()
    {
        $earlyTime = $this->getNextWeekdayAt(8, 0); // 8:00 is before 8:30

        $response = $this->postBooking( [
            'start_time' => $earlyTime->format('Y-m-d H:i:s'),
            'end_time' => $earlyTime->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(422);
    }

    #[Test]
    public function it_accepts_booking_at_earliest_time()
    {
        $earliestTime = $this->getNextWeekdayAt(8, 30);

        $response = $this->postBooking( [
            'start_time' => $earliestTime->format('Y-m-d H:i:s'),
            'end_time' => $earliestTime->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(201);
    }

    #[Test]
    public function it_rejects_booking_after_working_hours()
    {
        $lateTime = $this->getNextWeekdayAt(18, 30);

        $response = $this->postBooking( [
            'start_time' => $lateTime->format('Y-m-d H:i:s'),
            'end_time' => $lateTime->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(422);
    }

    #[Test]
    public function it_accepts_booking_at_latest_time()
    {
        $latestTime = $this->getNextWeekdayAt(17, 30);

        $response = $this->postBooking( [
            'start_time' => $latestTime->format('Y-m-d H:i:s'),
            'end_time' => $latestTime->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(201);
    }

    #[Test]
    public function it_rejects_booking_with_invalid_minutes()
    {
        $invalidTime = $this->getNextWeekdayAt(10, 15); // 15 minutes is invalid

        $response = $this->postBooking( [
            'start_time' => $invalidTime->format('Y-m-d H:i:s'),
            'end_time' => $invalidTime->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(422);
    }

    // ============================================
    // SLOT AVAILABILITY TESTS
    // ============================================

    #[Test]
    public function it_rejects_booking_for_already_booked_slot()
    {
        $bookingTime = $this->getNextWeekdayAt(10, 0);

        // Create existing booking
        Booking::create([
            'start_time' => $bookingTime,
            'end_time' => $bookingTime->copy()->addMinutes(30),
            'user_name' => 'Existing User',
        ]);

        $response = $this->postBooking( [
            'start_time' => $bookingTime->format('Y-m-d H:i:s'),
            'end_time' => $bookingTime->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'New User',
        ]);

        // 409 Conflict is returned for booking conflicts (already booked slots)
        $response->assertStatus(409);
    }

    #[Test]
    public function it_rejects_booking_for_blocked_slot()
    {
        $bookingTime = $this->getNextWeekdayAt(14, 0);

        // Create blocked slot
        BlockedSlot::create([
            'date' => $bookingTime->format('Y-m-d'),
            'start_time' => '14:00',
            'end_time' => '15:00',
            'reason' => 'Maintenance',
        ]);

        $response = $this->postBooking( [
            'start_time' => $bookingTime->format('Y-m-d H:i:s'),
            'end_time' => $bookingTime->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        // 409 Conflict is returned for blocked slots
        $response->assertStatus(409);
    }

    #[Test]
    public function it_accepts_booking_for_available_slot()
    {
        $bookingTime = $this->getNextWeekdayAt(11, 0);

        $response = $this->postBooking( [
            'start_time' => $bookingTime->format('Y-m-d H:i:s'),
            'end_time' => $bookingTime->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('bookings', [
            'user_name' => 'Test User',
        ]);
    }

    // ============================================
    // MULTI-SLOT BOOKING TESTS
    // ============================================

    #[Test]
    public function it_creates_booking_with_multiple_slots()
    {
        $startTime = $this->getNextWeekdayAt(10, 0);
        $endTime = $startTime->copy()->addHours(2); // 2 hour booking (4 slots)

        $response = $this->postBooking( [
            'start_time' => $startTime->format('Y-m-d H:i:s'),
            'end_time' => $endTime->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(201);
    }

    #[Test]
    public function it_rejects_multi_slot_booking_with_blocked_slot_in_middle()
    {
        $startTime = $this->getNextWeekdayAt(10, 0);
        $endTime = $startTime->copy()->addHours(2);

        // Block slot in the middle (10:30-11:00)
        BlockedSlot::create([
            'date' => $startTime->format('Y-m-d'),
            'start_time' => '10:30',
            'end_time' => '11:00',
            'reason' => 'Maintenance',
        ]);

        $response = $this->postBooking( [
            'start_time' => $startTime->format('Y-m-d H:i:s'),
            'end_time' => $endTime->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        // 409 Conflict is returned for blocked slots
        $response->assertStatus(409);
    }

    #[Test]
    public function it_rejects_multi_slot_booking_with_existing_booking_in_middle()
    {
        $startTime = $this->getNextWeekdayAt(10, 0);
        $endTime = $startTime->copy()->addHours(2);

        // Create existing booking in the middle
        Booking::create([
            'start_time' => $startTime->copy()->addMinutes(30),
            'end_time' => $startTime->copy()->addMinutes(60),
            'user_name' => 'Existing User',
        ]);

        $response = $this->postBooking( [
            'start_time' => $startTime->format('Y-m-d H:i:s'),
            'end_time' => $endTime->format('Y-m-d H:i:s'),
            'user_name' => 'New User',
        ]);

        // 409 Conflict is returned for booking conflicts
        $response->assertStatus(409);
    }

    // ============================================
    // TIME FORMAT VALIDATION TESTS
    // ============================================

    #[Test]
    public function it_rejects_invalid_date_format()
    {
        $response = $this->postBooking( [
            'start_time' => '2025-13-45 25:99:99', // Invalid date
            'end_time' => '2025-13-45 26:99:99',
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(422);
    }

    #[Test]
    public function it_rejects_end_time_before_start_time()
    {
        $startTime = $this->getNextWeekdayAt(10, 0);

        $response = $this->postBooking( [
            'start_time' => $startTime->format('Y-m-d H:i:s'),
            'end_time' => $startTime->copy()->subMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['end_time']);
    }

    #[Test]
    public function it_rejects_end_time_equal_to_start_time()
    {
        $startTime = $this->getNextWeekdayAt(10, 0);

        $response = $this->postBooking( [
            'start_time' => $startTime->format('Y-m-d H:i:s'),
            'end_time' => $startTime->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['end_time']);
    }

    // ============================================
    // BOOKING CANCELLATION TESTS
    // ============================================

    #[Test]
    public function it_can_cancel_existing_booking()
    {
        $bookingTime = $this->getNextWeekdayAt(15, 0);

        $booking = Booking::create([
            'start_time' => $bookingTime,
            'end_time' => $bookingTime->copy()->addMinutes(30),
            'user_name' => 'Test User',
        ]);

        $response = $this->deleteBooking($booking->id);

        $response->assertStatus(200);
        $this->assertDatabaseMissing('bookings', ['id' => $booking->id]);
    }

    #[Test]
    public function it_returns_404_for_non_existent_booking()
    {
        $response = $this->deleteJson('/api/bookings/99999', [], [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(404);
    }

    // ============================================
    // EDGE CASE TESTS
    // ============================================

    #[Test]
    public function it_handles_booking_at_exact_midnight_boundary()
    {
        // Booking at end of day should fail (18:00 is just for ending)
        $endOfDay = $this->getNextWeekdayAt(18, 0);

        $response = $this->postBooking( [
            'start_time' => $endOfDay->format('Y-m-d H:i:s'),
            'end_time' => $endOfDay->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(422);
    }

    #[Test]
    public function it_handles_booking_spanning_end_of_working_hours()
    {
        // Booking that would end after 18:00 should fail
        $lateBooking = $this->getNextWeekdayAt(17, 30);

        $response = $this->postBooking( [
            'start_time' => $lateBooking->format('Y-m-d H:i:s'),
            'end_time' => $lateBooking->copy()->addHours(1)->format('Y-m-d H:i:s'), // Would end at 18:30
            'user_name' => 'Test User',
        ]);

        $response->assertStatus(422);
    }

    #[Test]
    public function it_handles_unicode_names_correctly()
    {
        $names = [
            'Георги Димитров',     // Bulgarian
            'Müller Schmidt',       // German
            'José García',          // Spanish
            'François Dubois',      // French
            'Αλέξανδρος',          // Greek
        ];

        $hour = 9; // Start at 9:00
        foreach ($names as $name) {
            $startTime = $this->getNextWeekdayAt($hour, 0);

            $response = $this->postBooking( [
                'start_time' => $startTime->format('Y-m-d H:i:s'),
                'end_time' => $startTime->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
                'user_name' => $name,
            ]);

            $response->assertStatus(201, "Failed for name: {$name}");
            $hour++; // Use different hour for each name
        }
    }

    #[Test]
    public function it_handles_consecutive_bookings()
    {
        $time1 = $this->getNextWeekdayAt(10, 0);
        $time2 = $this->getNextWeekdayAt(10, 30);

        // First booking
        $response1 = $this->postBooking( [
            'start_time' => $time1->format('Y-m-d H:i:s'),
            'end_time' => $time1->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'User One',
        ]);

        $response1->assertStatus(201);

        // Second booking right after
        $response2 = $this->postBooking( [
            'start_time' => $time2->format('Y-m-d H:i:s'),
            'end_time' => $time2->copy()->addMinutes(30)->format('Y-m-d H:i:s'),
            'user_name' => 'User Two',
        ]);

        $response2->assertStatus(201);
    }

    #[Test]
    public function it_handles_maximum_name_length()
    {
        $longName = str_repeat('A', 255);

        $response = $this->postBooking( $this->createBookingRequest([
            'user_name' => $longName,
        ]));

        $response->assertStatus(201);
    }

    #[Test]
    public function it_rejects_name_exceeding_maximum_length()
    {
        $tooLongName = str_repeat('A', 256);

        $response = $this->postBooking( $this->createBookingRequest([
            'user_name' => $tooLongName,
        ]));

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['user_name']);
    }
}
