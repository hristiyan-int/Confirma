<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\BlockedSlot;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BookingApiTest extends TestCase
{
    use RefreshDatabase;

    protected string $webhookToken = 'test-webhook-token';

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.n8n.webhook_token' => $this->webhookToken]);
    }

    /**
     * Get a valid future weekday for testing
     */
    protected function getNextWeekday(): Carbon
    {
        $date = Carbon::tomorrow();
        while ($date->isWeekend()) {
            $date->addDay();
        }
        return $date;
    }

    /**
     * Create booking data for a specific date and time
     */
    protected function makeBookingData(Carbon $date, int $hour, int $minute, int $durationMinutes, string $userName = 'Test User'): array
    {
        $startTime = $date->copy()->setHour($hour)->setMinute($minute)->setSecond(0);
        $endTime = $startTime->copy()->addMinutes($durationMinutes);

        return [
            'start_time' => $startTime->format('Y-m-d H:i:s'),
            'end_time' => $endTime->format('Y-m-d H:i:s'),
            'user_name' => $userName,
        ];
    }

    // ==========================================
    // STANDARD BOOKING TESTS (30-minute slots)
    // ==========================================

    public function test_can_create_booking_with_30_minute_duration(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 30);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => 'Резервацията е създадена успешно',
            ]);

        $this->assertDatabaseHas('bookings', [
            'user_name' => 'Test User',
        ]);
    }

    public function test_can_create_booking_with_60_minute_duration(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 60);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(60, $booking->start_time->diffInMinutes($booking->end_time));
    }

    public function test_can_create_booking_with_90_minute_duration(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 90);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(90, $booking->start_time->diffInMinutes($booking->end_time));
    }

    // ==========================================
    // UNORTHODOX DURATION TESTS
    // ==========================================

    public function test_can_create_booking_with_40_minute_duration(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 40);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(40, $booking->start_time->diffInMinutes($booking->end_time));
    }

    public function test_can_create_booking_with_55_minute_duration(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 55);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(55, $booking->start_time->diffInMinutes($booking->end_time));
    }

    public function test_can_create_booking_with_70_minute_duration(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 70, 'Иван Петров');

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(70, $booking->start_time->diffInMinutes($booking->end_time));
    }

    public function test_can_create_booking_with_45_minute_duration(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 9, 30, 45);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(45, $booking->start_time->diffInMinutes($booking->end_time));
    }

    public function test_can_create_booking_with_75_minute_duration(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 14, 0, 75);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(75, $booking->start_time->diffInMinutes($booking->end_time));
    }

    public function test_can_create_booking_with_100_minute_duration(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 100);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(100, $booking->start_time->diffInMinutes($booking->end_time));
    }

    public function test_can_create_booking_with_15_minute_duration(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 15);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(15, $booking->start_time->diffInMinutes($booking->end_time));
    }

    public function test_can_create_booking_spanning_multiple_hours(): void
    {
        $date = $this->getNextWeekday();
        // 3 hours and 20 minutes
        $data = $this->makeBookingData($date, 10, 0, 200);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(200, $booking->start_time->diffInMinutes($booking->end_time));
    }

    // ==========================================
    // VALIDATION TESTS
    // ==========================================

    public function test_cannot_create_booking_without_authentication(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 30);

        $response = $this->postJson('/api/bookings', $data);

        $response->assertStatus(401);
    }

    public function test_cannot_create_booking_with_invalid_token(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 30);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => 'invalid-token',
        ]);

        $response->assertStatus(401);
    }

    public function test_cannot_create_booking_on_weekend_saturday(): void
    {
        $saturday = Carbon::now()->next(Carbon::SATURDAY);
        $data = $this->makeBookingData($saturday, 10, 0, 30);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422);
    }

    public function test_cannot_create_booking_on_weekend_sunday(): void
    {
        $sunday = Carbon::now()->next(Carbon::SUNDAY);
        $data = $this->makeBookingData($sunday, 10, 0, 30);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422);
    }

    public function test_cannot_create_booking_before_working_hours(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 7, 0, 30);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422);
    }

    public function test_cannot_create_booking_at_8_am_before_830(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 8, 0, 30);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422);
    }

    public function test_can_create_booking_at_830_am(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 8, 30, 30);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);
    }

    public function test_cannot_create_booking_ending_after_6pm(): void
    {
        $date = $this->getNextWeekday();
        // Start at 17:30, end at 18:30 (after working hours)
        $data = $this->makeBookingData($date, 17, 30, 60);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422);
    }

    public function test_can_create_booking_ending_exactly_at_6pm(): void
    {
        $date = $this->getNextWeekday();
        // Start at 17:30, end at 18:00
        $data = $this->makeBookingData($date, 17, 30, 30);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);
    }

    public function test_cannot_create_booking_with_non_30_minute_start_interval(): void
    {
        $date = $this->getNextWeekday();
        // Start at 10:15 (not a 30-minute interval)
        $data = $this->makeBookingData($date, 10, 15, 30);

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422);
    }

    public function test_cannot_create_booking_with_end_time_before_start_time(): void
    {
        $date = $this->getNextWeekday();
        $startTime = $date->copy()->setHour(11)->setMinute(0)->setSecond(0);
        $endTime = $date->copy()->setHour(10)->setMinute(0)->setSecond(0);

        $response = $this->postJson('/api/bookings', [
            'start_time' => $startTime->format('Y-m-d H:i:s'),
            'end_time' => $endTime->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ], [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422);
    }

    public function test_cannot_create_booking_with_missing_user_name(): void
    {
        $date = $this->getNextWeekday();
        $startTime = $date->copy()->setHour(10)->setMinute(0)->setSecond(0);
        $endTime = $startTime->copy()->addMinutes(30);

        $response = $this->postJson('/api/bookings', [
            'start_time' => $startTime->format('Y-m-d H:i:s'),
            'end_time' => $endTime->format('Y-m-d H:i:s'),
        ], [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422);
    }

    public function test_cannot_create_booking_with_too_short_user_name(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 30, 'A');

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422);
    }

    public function test_cannot_create_booking_with_invalid_characters_in_name(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 30, 'Test@User123');

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422);
    }

    public function test_can_create_booking_with_cyrillic_name(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 30, 'Иван Петров');

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('bookings', [
            'user_name' => 'Иван Петров',
        ]);
    }

    public function test_can_create_booking_with_hyphenated_name(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 30, 'Mary-Jane Watson');

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);
    }

    // ==========================================
    // CONFLICT DETECTION TESTS
    // ==========================================

    public function test_cannot_create_overlapping_booking_same_slot(): void
    {
        $date = $this->getNextWeekday();

        // Create first booking
        Booking::factory()->create([
            'start_time' => $date->copy()->setHour(10)->setMinute(0)->setSecond(0),
            'end_time' => $date->copy()->setHour(10)->setMinute(30)->setSecond(0),
            'user_name' => 'First User',
        ]);

        // Try to create overlapping booking
        $data = $this->makeBookingData($date, 10, 0, 30, 'Second User');

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(409);
    }

    public function test_cannot_create_booking_that_starts_during_existing(): void
    {
        $date = $this->getNextWeekday();

        // Create first booking 10:00-11:00
        Booking::factory()->create([
            'start_time' => $date->copy()->setHour(10)->setMinute(0)->setSecond(0),
            'end_time' => $date->copy()->setHour(11)->setMinute(0)->setSecond(0),
            'user_name' => 'First User',
        ]);

        // Try to create booking starting at 10:30 (during existing)
        $data = $this->makeBookingData($date, 10, 30, 60, 'Second User');

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(409);
    }

    public function test_cannot_create_booking_that_ends_during_existing(): void
    {
        $date = $this->getNextWeekday();

        // Create first booking 10:00-11:00
        Booking::factory()->create([
            'start_time' => $date->copy()->setHour(10)->setMinute(0)->setSecond(0),
            'end_time' => $date->copy()->setHour(11)->setMinute(0)->setSecond(0),
            'user_name' => 'First User',
        ]);

        // Try to create booking 9:30-10:30 (ends during existing)
        $data = $this->makeBookingData($date, 9, 30, 60, 'Second User');

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(409);
    }

    public function test_cannot_create_booking_that_contains_existing(): void
    {
        $date = $this->getNextWeekday();

        // Create first booking 10:30-11:00
        Booking::factory()->create([
            'start_time' => $date->copy()->setHour(10)->setMinute(30)->setSecond(0),
            'end_time' => $date->copy()->setHour(11)->setMinute(0)->setSecond(0),
            'user_name' => 'First User',
        ]);

        // Try to create booking 10:00-12:00 (contains existing)
        $data = $this->makeBookingData($date, 10, 0, 120, 'Second User');

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(409);
    }

    public function test_can_create_adjacent_booking_after_existing(): void
    {
        $date = $this->getNextWeekday();

        // Create first booking 10:00-10:30
        Booking::factory()->create([
            'start_time' => $date->copy()->setHour(10)->setMinute(0)->setSecond(0),
            'end_time' => $date->copy()->setHour(10)->setMinute(30)->setSecond(0),
            'user_name' => 'First User',
        ]);

        // Create adjacent booking 10:30-11:00
        $data = $this->makeBookingData($date, 10, 30, 30, 'Second User');

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);
    }

    public function test_can_create_adjacent_booking_before_existing(): void
    {
        $date = $this->getNextWeekday();

        // Create first booking 10:30-11:00
        Booking::factory()->create([
            'start_time' => $date->copy()->setHour(10)->setMinute(30)->setSecond(0),
            'end_time' => $date->copy()->setHour(11)->setMinute(0)->setSecond(0),
            'user_name' => 'First User',
        ]);

        // Create adjacent booking 10:00-10:30
        $data = $this->makeBookingData($date, 10, 0, 30, 'Second User');

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);
    }

    public function test_cannot_create_booking_in_blocked_slot(): void
    {
        $date = $this->getNextWeekday();

        // Create blocked slot
        BlockedSlot::factory()->create([
            'date' => $date->format('Y-m-d'),
            'start_time' => '10:00',
            'end_time' => '11:00',
            'reason' => 'Maintenance',
        ]);

        // Try to book during blocked time
        $data = $this->makeBookingData($date, 10, 0, 30, 'Test User');

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(409);
    }

    public function test_cannot_create_booking_partially_in_blocked_slot(): void
    {
        $date = $this->getNextWeekday();

        // Create blocked slot 10:00-10:30
        BlockedSlot::factory()->create([
            'date' => $date->format('Y-m-d'),
            'start_time' => '10:00',
            'end_time' => '10:30',
            'reason' => 'Maintenance',
        ]);

        // Try to book 9:30-10:30 (partially blocked)
        $data = $this->makeBookingData($date, 9, 30, 60, 'Test User');

        $response = $this->postJson('/api/bookings', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(409);
    }

    // ==========================================
    // GET BOOKING TESTS
    // ==========================================

    public function test_can_get_single_booking(): void
    {
        $booking = Booking::factory()->create();

        $response = $this->getJson("/api/bookings/{$booking->id}", [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
            ]);
    }

    public function test_get_nonexistent_booking_returns_404(): void
    {
        $response = $this->getJson('/api/bookings/99999', [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(404);
    }

    // ==========================================
    // AVAILABILITY TESTS
    // ==========================================

    public function test_can_get_availability_for_date(): void
    {
        $date = $this->getNextWeekday();

        $response = $this->getJson("/api/availability/{$date->format('Y-m-d')}", [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'date',
                'slots' => [
                    '*' => ['hour', 'time', 'datetime', 'status', 'booking'],
                ],
            ]);
    }

    public function test_availability_shows_booked_slots(): void
    {
        $date = $this->getNextWeekday();

        // Create a booking
        Booking::factory()->create([
            'start_time' => $date->copy()->setHour(10)->setMinute(0)->setSecond(0),
            'end_time' => $date->copy()->setHour(10)->setMinute(30)->setSecond(0),
            'user_name' => 'Test User',
        ]);

        $response = $this->getJson("/api/availability/{$date->format('Y-m-d')}", [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(200);

        $slots = $response->json('slots');
        $bookedSlot = collect($slots)->firstWhere('time', '10:00');

        $this->assertEquals('резервиран', $bookedSlot['status']);
        $this->assertEquals('Test User', $bookedSlot['booking']['user_name']);
    }

    public function test_availability_shows_blocked_slots(): void
    {
        $date = $this->getNextWeekday();

        // Create a blocked slot
        BlockedSlot::factory()->create([
            'date' => $date->format('Y-m-d'),
            'start_time' => '14:00',
            'end_time' => '15:00',
            'reason' => 'Maintenance',
        ]);

        $response = $this->getJson("/api/availability/{$date->format('Y-m-d')}", [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(200);

        $slots = $response->json('slots');
        $blockedSlot = collect($slots)->firstWhere('time', '14:00');

        $this->assertEquals('блокиран', $blockedSlot['status']);
    }

    public function test_can_get_availability_via_post(): void
    {
        $date = $this->getNextWeekday();

        $response = $this->postJson('/api/availability', [
            'date' => $date->format('Y-m-d'),
        ], [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'date' => $date->format('Y-m-d'),
            ]);
    }

    // ==========================================
    // CANCEL BOOKING TESTS
    // ==========================================

    public function test_can_cancel_booking(): void
    {
        $booking = Booking::factory()->create();

        $response = $this->deleteJson("/api/bookings/{$booking->id}", [], [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Резервацията е отменена успешно',
            ]);

        $this->assertDatabaseMissing('bookings', ['id' => $booking->id]);
    }

    public function test_cancel_nonexistent_booking_returns_404(): void
    {
        $response = $this->deleteJson('/api/bookings/99999', [], [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(404);
    }

    // ==========================================
    // BEARER TOKEN AUTHENTICATION TESTS
    // ==========================================

    public function test_can_authenticate_with_bearer_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test-token')->plainTextToken;

        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 30);

        $response = $this->postJson('/api/bookings', $data, [
            'Authorization' => "Bearer {$token}",
        ]);

        $response->assertStatus(201);
    }

    public function test_cannot_authenticate_with_invalid_bearer_token(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 30);

        $response = $this->postJson('/api/bookings', $data, [
            'Authorization' => 'Bearer invalid-token',
        ]);

        $response->assertStatus(401);
    }
}
