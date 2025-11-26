<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\BlockedSlot;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminBookingTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected string $token;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create(['username' => 'admin']);
        $this->token = $this->admin->createToken('admin-token')->plainTextToken;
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
     * Create booking data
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
    // LIST BOOKINGS TESTS
    // ==========================================

    public function test_admin_can_list_all_bookings(): void
    {
        Booking::factory()->count(5)->create();

        $response = $this->getJson('/api/admin/bookings', [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'data' => [
                    '*' => ['id', 'start_time', 'end_time', 'user_name', 'created_at'],
                ],
            ]);

        $this->assertCount(5, $response->json('data'));
    }

    public function test_bookings_are_ordered_by_start_time_descending(): void
    {
        $date = $this->getNextWeekday();

        $booking1 = Booking::factory()->create([
            'start_time' => $date->copy()->setHour(9)->setMinute(0),
            'end_time' => $date->copy()->setHour(9)->setMinute(30),
        ]);

        $booking2 = Booking::factory()->create([
            'start_time' => $date->copy()->setHour(14)->setMinute(0),
            'end_time' => $date->copy()->setHour(14)->setMinute(30),
        ]);

        $response = $this->getJson('/api/admin/bookings', [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $data = $response->json('data');
        $this->assertEquals($booking2->id, $data[0]['id']);
        $this->assertEquals($booking1->id, $data[1]['id']);
    }

    // ==========================================
    // CREATE BOOKING TESTS (ADMIN)
    // ==========================================

    public function test_admin_can_create_booking(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 30, 'Иван Петров');

        $response = $this->postJson('/api/admin/bookings', $data, [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => 'Резервацията е създадена успешно',
            ]);

        $this->assertDatabaseHas('bookings', [
            'user_name' => 'Иван Петров',
        ]);
    }

    public function test_admin_create_booking_creates_audit_log(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 30, 'Test User');

        $this->postJson('/api/admin/bookings', $data, [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'create',
            'entity_type' => 'Booking',
            'user_id' => $this->admin->id,
            'user_name' => 'admin',
        ]);
    }

    public function test_admin_can_create_booking_with_unorthodox_duration_45_min(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 45);

        $response = $this->postJson('/api/admin/bookings', $data, [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(45, $booking->start_time->diffInMinutes($booking->end_time));
    }

    public function test_admin_can_create_booking_with_unorthodox_duration_75_min(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeBookingData($date, 10, 0, 75);

        $response = $this->postJson('/api/admin/bookings', $data, [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(75, $booking->start_time->diffInMinutes($booking->end_time));
    }

    public function test_admin_cannot_create_conflicting_booking(): void
    {
        $date = $this->getNextWeekday();

        // Create existing booking
        Booking::factory()->create([
            'start_time' => $date->copy()->setHour(10)->setMinute(0),
            'end_time' => $date->copy()->setHour(11)->setMinute(0),
        ]);

        // Try to create overlapping booking
        $data = $this->makeBookingData($date, 10, 30, 60);

        $response = $this->postJson('/api/admin/bookings', $data, [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(409);
    }

    // ==========================================
    // UPDATE BOOKING TESTS
    // ==========================================

    public function test_admin_can_update_booking_user_name(): void
    {
        $booking = Booking::factory()->create(['user_name' => 'Original User']);

        $response = $this->putJson("/api/admin/bookings/{$booking->id}", [
            'user_name' => 'Updated User',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200)
            ->assertJson(['success' => true]);

        $this->assertDatabaseHas('bookings', [
            'id' => $booking->id,
            'user_name' => 'Updated User',
        ]);
    }

    public function test_admin_can_update_booking_time(): void
    {
        $date = $this->getNextWeekday();

        $booking = Booking::factory()->create([
            'start_time' => $date->copy()->setHour(10)->setMinute(0),
            'end_time' => $date->copy()->setHour(10)->setMinute(30),
        ]);

        $newStartTime = $date->copy()->setHour(14)->setMinute(0)->setSecond(0);
        $newEndTime = $date->copy()->setHour(15)->setMinute(0)->setSecond(0);

        $response = $this->putJson("/api/admin/bookings/{$booking->id}", [
            'start_time' => $newStartTime->format('Y-m-d H:i:s'),
            'end_time' => $newEndTime->format('Y-m-d H:i:s'),
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200);

        $booking->refresh();
        $this->assertEquals($newStartTime->format('Y-m-d H:i:s'), $booking->start_time->format('Y-m-d H:i:s'));
    }

    public function test_admin_update_booking_creates_audit_log(): void
    {
        $booking = Booking::factory()->create();

        $this->putJson("/api/admin/bookings/{$booking->id}", [
            'user_name' => 'Updated User',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'update',
            'entity_type' => 'Booking',
            'entity_id' => $booking->id,
            'user_name' => 'admin',
        ]);
    }

    public function test_admin_cannot_update_booking_to_conflict(): void
    {
        $date = $this->getNextWeekday();

        // Create two bookings
        $booking1 = Booking::factory()->create([
            'start_time' => $date->copy()->setHour(10)->setMinute(0),
            'end_time' => $date->copy()->setHour(10)->setMinute(30),
        ]);

        $booking2 = Booking::factory()->create([
            'start_time' => $date->copy()->setHour(14)->setMinute(0),
            'end_time' => $date->copy()->setHour(14)->setMinute(30),
        ]);

        // Try to move booking2 to overlap with booking1
        $response = $this->putJson("/api/admin/bookings/{$booking2->id}", [
            'start_time' => $date->copy()->setHour(10)->setMinute(0)->format('Y-m-d H:i:s'),
            'end_time' => $date->copy()->setHour(10)->setMinute(30)->format('Y-m-d H:i:s'),
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        // The validation can happen at request validation (422) or service layer (409)
        $this->assertTrue(in_array($response->status(), [409, 422]));

        // Verify the booking was NOT updated
        $booking2->refresh();
        $this->assertEquals(14, $booking2->start_time->hour);
    }

    public function test_admin_can_update_booking_to_same_time(): void
    {
        $date = $this->getNextWeekday();

        $booking = Booking::factory()->create([
            'start_time' => $date->copy()->setHour(10)->setMinute(0),
            'end_time' => $date->copy()->setHour(10)->setMinute(30),
            'user_name' => 'Original',
        ]);

        // Update only the name, keeping the same time
        $response = $this->putJson("/api/admin/bookings/{$booking->id}", [
            'start_time' => $date->copy()->setHour(10)->setMinute(0)->format('Y-m-d H:i:s'),
            'end_time' => $date->copy()->setHour(10)->setMinute(30)->format('Y-m-d H:i:s'),
            'user_name' => 'Updated',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200);
    }

    public function test_update_nonexistent_booking_returns_404(): void
    {
        $response = $this->putJson('/api/admin/bookings/99999', [
            'user_name' => 'Test',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(404);
    }

    // ==========================================
    // DELETE BOOKING TESTS
    // ==========================================

    public function test_admin_can_delete_booking(): void
    {
        $booking = Booking::factory()->create();

        $response = $this->deleteJson("/api/admin/bookings/{$booking->id}", [], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Резервацията е изтрита успешно',
            ]);

        $this->assertDatabaseMissing('bookings', ['id' => $booking->id]);
    }

    public function test_admin_delete_booking_creates_audit_log(): void
    {
        $booking = Booking::factory()->create(['user_name' => 'Test User']);

        $this->deleteJson("/api/admin/bookings/{$booking->id}", [], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'delete',
            'entity_type' => 'Booking',
            'entity_id' => $booking->id,
            'user_name' => 'admin',
        ]);
    }

    public function test_delete_nonexistent_booking_returns_404(): void
    {
        $response = $this->deleteJson('/api/admin/bookings/99999', [], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(404);
    }

    // ==========================================
    // BOOKING HISTORY TESTS
    // ==========================================

    public function test_admin_can_get_booking_history(): void
    {
        Booking::factory()->count(20)->create();

        $response = $this->getJson('/api/admin/bookings/history', [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'data',
                'pagination' => [
                    'current_page',
                    'last_page',
                    'per_page',
                    'total',
                ],
            ]);
    }

    public function test_booking_history_has_default_pagination(): void
    {
        Booking::factory()->count(20)->create();

        $response = $this->getJson('/api/admin/bookings/history', [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $this->assertEquals(15, $response->json('pagination.per_page'));
        $this->assertCount(15, $response->json('data'));
    }

    public function test_booking_history_respects_per_page_parameter(): void
    {
        Booking::factory()->count(20)->create();

        $response = $this->getJson('/api/admin/bookings/history?per_page=5', [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $this->assertEquals(5, $response->json('pagination.per_page'));
        $this->assertCount(5, $response->json('data'));
    }

    public function test_booking_history_ordered_by_created_at_descending(): void
    {
        $oldBooking = Booking::factory()->create();
        $oldBooking->created_at = Carbon::now()->subDays(5);
        $oldBooking->save();

        $newBooking = Booking::factory()->create();

        $response = $this->getJson('/api/admin/bookings/history', [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $data = $response->json('data');
        $this->assertEquals($newBooking->id, $data[0]['id']);
        $this->assertEquals($oldBooking->id, $data[1]['id']);
    }

    // ==========================================
    // EDGE CASES
    // ==========================================

    public function test_admin_can_create_booking_for_entire_day(): void
    {
        $date = $this->getNextWeekday();

        // 8:30 to 18:00 = 570 minutes
        $data = $this->makeBookingData($date, 8, 30, 570);

        $response = $this->postJson('/api/admin/bookings', $data, [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals('08:30:00', $booking->start_time->format('H:i:s'));
        $this->assertEquals('18:00:00', $booking->end_time->format('H:i:s'));
    }

    public function test_admin_can_manage_multiple_bookings_same_day(): void
    {
        $date = $this->getNextWeekday();

        // Create morning booking
        $this->postJson('/api/admin/bookings', $this->makeBookingData($date, 9, 0, 60, 'Morning User'), [
            'Authorization' => "Bearer {$this->token}",
        ])->assertStatus(201);

        // Create afternoon booking
        $this->postJson('/api/admin/bookings', $this->makeBookingData($date, 14, 0, 90, 'Afternoon User'), [
            'Authorization' => "Bearer {$this->token}",
        ])->assertStatus(201);

        // Create evening booking
        $this->postJson('/api/admin/bookings', $this->makeBookingData($date, 17, 0, 60, 'Evening User'), [
            'Authorization' => "Bearer {$this->token}",
        ])->assertStatus(201);

        $this->assertDatabaseCount('bookings', 3);
    }

    public function test_deleting_booking_frees_up_slot_for_new_booking(): void
    {
        $date = $this->getNextWeekday();

        // Create and delete a booking
        $booking = Booking::factory()->create([
            'start_time' => $date->copy()->setHour(10)->setMinute(0),
            'end_time' => $date->copy()->setHour(11)->setMinute(0),
        ]);

        $this->deleteJson("/api/admin/bookings/{$booking->id}", [], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        // Now create a new booking at the same time
        $data = $this->makeBookingData($date, 10, 0, 60);

        $response = $this->postJson('/api/admin/bookings', $data, [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(201);
    }
}
