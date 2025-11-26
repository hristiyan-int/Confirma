<?php

namespace Tests\Unit;

use App\Models\Booking;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BookingModelTest extends TestCase
{
    use RefreshDatabase;

    // ==========================================
    // FACTORY & CREATION TESTS
    // ==========================================

    public function test_booking_can_be_created(): void
    {
        $booking = Booking::factory()->create([
            'user_name' => 'Test User',
        ]);

        $this->assertDatabaseHas('bookings', [
            'user_name' => 'Test User',
        ]);
    }

    public function test_booking_has_fillable_attributes(): void
    {
        $startTime = Carbon::tomorrow()->setTime(10, 0);
        $endTime = Carbon::tomorrow()->setTime(11, 0);

        $booking = Booking::create([
            'start_time' => $startTime,
            'end_time' => $endTime,
            'user_name' => 'Test User',
            'duration' => 60,
            'invitee_emails' => ['test@example.com'],
        ]);

        $this->assertEquals('Test User', $booking->user_name);
        $this->assertEquals(60, $booking->duration);
    }

    // ==========================================
    // ATTRIBUTE CASTING TESTS
    // ==========================================

    public function test_start_time_is_cast_to_datetime(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => '2025-01-15 10:00:00',
        ]);

        $this->assertInstanceOf(Carbon::class, $booking->start_time);
    }

    public function test_end_time_is_cast_to_datetime(): void
    {
        $booking = Booking::factory()->create([
            'end_time' => '2025-01-15 11:00:00',
        ]);

        $this->assertInstanceOf(Carbon::class, $booking->end_time);
    }

    public function test_duration_is_cast_to_integer(): void
    {
        $booking = Booking::factory()->create([
            'duration' => '30',
        ]);

        $this->assertIsInt($booking->duration);
    }

    public function test_invitee_emails_is_cast_to_array(): void
    {
        $emails = ['user1@example.com', 'user2@example.com'];

        $booking = Booking::factory()->create([
            'invitee_emails' => $emails,
        ]);

        $this->assertIsArray($booking->invitee_emails);
        $this->assertEquals($emails, $booking->invitee_emails);
    }

    public function test_invitee_emails_can_be_null(): void
    {
        $booking = Booking::factory()->create([
            'invitee_emails' => null,
        ]);

        $this->assertNull($booking->invitee_emails);
    }

    // ==========================================
    // TIMESTAMP TESTS
    // ==========================================

    public function test_booking_has_timestamps(): void
    {
        $booking = Booking::factory()->create();

        $this->assertNotNull($booking->created_at);
        $this->assertNotNull($booking->updated_at);
    }

    public function test_updated_at_changes_on_update(): void
    {
        $booking = Booking::factory()->create();
        $originalUpdatedAt = $booking->updated_at;

        // Wait a moment to ensure different timestamp
        sleep(1);

        $booking->update(['user_name' => 'Updated User']);
        $booking->refresh();

        $this->assertTrue($booking->updated_at->gt($originalUpdatedAt));
    }

    // ==========================================
    // QUERY TESTS
    // ==========================================

    public function test_can_query_bookings_by_date(): void
    {
        $tomorrow = Carbon::tomorrow();

        Booking::factory()->create([
            'start_time' => $tomorrow->copy()->setTime(10, 0),
            'end_time' => $tomorrow->copy()->setTime(11, 0),
        ]);

        Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->addDays(2)->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->addDays(2)->setTime(11, 0),
        ]);

        $bookingsForTomorrow = Booking::whereDate('start_time', $tomorrow)->get();

        $this->assertCount(1, $bookingsForTomorrow);
    }

    public function test_can_query_bookings_by_user_name(): void
    {
        Booking::factory()->create(['user_name' => 'John']);
        Booking::factory()->create(['user_name' => 'Jane']);
        Booking::factory()->create(['user_name' => 'John']);

        $johnsBookings = Booking::where('user_name', 'John')->get();

        $this->assertCount(2, $johnsBookings);
    }
}
