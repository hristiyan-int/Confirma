<?php

namespace Tests\Feature;

use App\Models\BlockedSlot;
use App\Models\Booking;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminBlockedSlotTest extends TestCase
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

    // ==========================================
    // LIST BLOCKED SLOTS TESTS
    // ==========================================

    public function test_admin_can_list_all_blocked_slots(): void
    {
        BlockedSlot::factory()->count(5)->create();

        $response = $this->getJson('/api/admin/blocked-slots', [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'blocked_slots' => [
                    '*' => ['id', 'date', 'start_time', 'end_time', 'reason'],
                ],
            ]);

        $this->assertCount(5, $response->json('blocked_slots'));
    }

    public function test_blocked_slots_are_ordered_by_date_descending(): void
    {
        $date1 = $this->getNextWeekday();
        $date2 = $this->getNextWeekday()->addDays(5);

        $older = BlockedSlot::factory()->create(['date' => $date1->format('Y-m-d')]);
        $newer = BlockedSlot::factory()->create(['date' => $date2->format('Y-m-d')]);

        $response = $this->getJson('/api/admin/blocked-slots', [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $data = $response->json('blocked_slots');
        $this->assertEquals($newer->id, $data[0]['id']);
        $this->assertEquals($older->id, $data[1]['id']);
    }

    // ==========================================
    // GET SINGLE BLOCKED SLOT TESTS
    // ==========================================

    public function test_admin_can_get_single_blocked_slot(): void
    {
        $blockedSlot = BlockedSlot::factory()->create([
            'reason' => 'Maintenance window',
        ]);

        $response = $this->getJson("/api/admin/blocked-slots/{$blockedSlot->id}", [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'blocked_slot' => [
                    'id' => $blockedSlot->id,
                    'reason' => 'Maintenance window',
                ],
            ]);
    }

    public function test_get_nonexistent_blocked_slot_returns_404(): void
    {
        $response = $this->getJson('/api/admin/blocked-slots/99999', [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(404);
    }

    // ==========================================
    // CREATE BLOCKED SLOT TESTS
    // ==========================================

    public function test_admin_can_create_blocked_slot(): void
    {
        $date = $this->getNextWeekday();

        $response = $this->postJson('/api/admin/blocked-slots', [
            'date' => $date->format('Y-m-d'),
            'start_time' => '10:00',
            'end_time' => '12:00',
            'reason' => 'System maintenance',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'blocked_slot' => [
                    'date' => $date->format('Y-m-d'),
                    'start_time' => '10:00',
                    'end_time' => '12:00',
                    'reason' => 'System maintenance',
                ],
            ]);

        // Verify the blocked slot was created
        $this->assertDatabaseCount('blocked_slots', 1);

        $blockedSlot = BlockedSlot::first();
        $this->assertEquals($date->format('Y-m-d'), $blockedSlot->date->format('Y-m-d'));
        $this->assertEquals('10:00', $blockedSlot->start_time);
        $this->assertEquals('12:00', $blockedSlot->end_time);
    }

    public function test_admin_can_create_blocked_slot_without_reason(): void
    {
        $date = $this->getNextWeekday();

        $response = $this->postJson('/api/admin/blocked-slots', [
            'date' => $date->format('Y-m-d'),
            'start_time' => '14:00',
            'end_time' => '15:00',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(201);
        $this->assertNull($response->json('blocked_slot.reason'));
    }

    public function test_cannot_create_blocked_slot_without_required_fields(): void
    {
        $response = $this->postJson('/api/admin/blocked-slots', [], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['date', 'start_time', 'end_time']);
    }

    public function test_cannot_create_blocked_slot_with_invalid_date_format(): void
    {
        $response = $this->postJson('/api/admin/blocked-slots', [
            'date' => '25-11-2025',
            'start_time' => '10:00',
            'end_time' => '12:00',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('date');
    }

    public function test_cannot_create_blocked_slot_with_invalid_time_format(): void
    {
        $date = $this->getNextWeekday();

        $response = $this->postJson('/api/admin/blocked-slots', [
            'date' => $date->format('Y-m-d'),
            'start_time' => '10:00:00',
            'end_time' => '12:00',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('start_time');
    }

    public function test_cannot_create_blocked_slot_with_end_before_start(): void
    {
        $date = $this->getNextWeekday();

        $response = $this->postJson('/api/admin/blocked-slots', [
            'date' => $date->format('Y-m-d'),
            'start_time' => '14:00',
            'end_time' => '12:00',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('end_time');
    }

    public function test_can_create_blocked_slot_for_entire_day(): void
    {
        $date = $this->getNextWeekday();

        $response = $this->postJson('/api/admin/blocked-slots', [
            'date' => $date->format('Y-m-d'),
            'start_time' => '08:30',
            'end_time' => '18:00',
            'reason' => 'Company holiday',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(201);
    }

    // ==========================================
    // UPDATE BLOCKED SLOT TESTS
    // ==========================================

    public function test_admin_can_update_blocked_slot_date(): void
    {
        $blockedSlot = BlockedSlot::factory()->create();
        $newDate = $this->getNextWeekday()->addDays(7);

        $response = $this->putJson("/api/admin/blocked-slots/{$blockedSlot->id}", [
            'date' => $newDate->format('Y-m-d'),
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200);
        $this->assertEquals($newDate->format('Y-m-d'), $response->json('blocked_slot.date'));
    }

    public function test_admin_can_update_blocked_slot_times(): void
    {
        $blockedSlot = BlockedSlot::factory()->create([
            'start_time' => '10:00',
            'end_time' => '11:00',
        ]);

        $response = $this->putJson("/api/admin/blocked-slots/{$blockedSlot->id}", [
            'start_time' => '14:00',
            'end_time' => '16:00',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200);
        $this->assertEquals('14:00', $response->json('blocked_slot.start_time'));
        $this->assertEquals('16:00', $response->json('blocked_slot.end_time'));
    }

    public function test_admin_can_update_blocked_slot_reason(): void
    {
        $blockedSlot = BlockedSlot::factory()->create(['reason' => 'Old reason']);

        $response = $this->putJson("/api/admin/blocked-slots/{$blockedSlot->id}", [
            'reason' => 'New reason',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200);
        $this->assertEquals('New reason', $response->json('blocked_slot.reason'));
    }

    public function test_admin_can_clear_blocked_slot_reason(): void
    {
        $blockedSlot = BlockedSlot::factory()->create(['reason' => 'Some reason']);

        $response = $this->putJson("/api/admin/blocked-slots/{$blockedSlot->id}", [
            'reason' => null,
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200);
        $this->assertNull($response->json('blocked_slot.reason'));
    }

    public function test_update_nonexistent_blocked_slot_returns_404(): void
    {
        $response = $this->putJson('/api/admin/blocked-slots/99999', [
            'reason' => 'Test',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(404);
    }

    // ==========================================
    // DELETE BLOCKED SLOT TESTS
    // ==========================================

    public function test_admin_can_delete_blocked_slot(): void
    {
        $blockedSlot = BlockedSlot::factory()->create();

        $response = $this->deleteJson("/api/admin/blocked-slots/{$blockedSlot->id}", [], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Blocked slot deleted successfully',
            ]);

        $this->assertDatabaseMissing('blocked_slots', ['id' => $blockedSlot->id]);
    }

    public function test_delete_nonexistent_blocked_slot_returns_404(): void
    {
        $response = $this->deleteJson('/api/admin/blocked-slots/99999', [], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(404);
    }

    // ==========================================
    // BLOCKED SLOT INTERACTION WITH BOOKINGS
    // ==========================================

    public function test_blocked_slot_prevents_booking_creation(): void
    {
        $date = $this->getNextWeekday();

        // Create blocked slot
        BlockedSlot::factory()->create([
            'date' => $date->format('Y-m-d'),
            'start_time' => '10:00',
            'end_time' => '12:00',
        ]);

        // Try to create booking in blocked time
        config(['services.n8n.webhook_token' => 'test-token']);

        $startTime = $date->copy()->setHour(10)->setMinute(30)->setSecond(0);
        $endTime = $startTime->copy()->addMinutes(30);

        $response = $this->postJson('/api/bookings', [
            'start_time' => $startTime->format('Y-m-d H:i:s'),
            'end_time' => $endTime->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ], [
            'X-Webhook-Token' => 'test-token',
        ]);

        $response->assertStatus(409);
    }

    public function test_can_book_before_blocked_slot(): void
    {
        $date = $this->getNextWeekday();

        // Create blocked slot 12:00-14:00
        BlockedSlot::factory()->create([
            'date' => $date->format('Y-m-d'),
            'start_time' => '12:00',
            'end_time' => '14:00',
        ]);

        config(['services.n8n.webhook_token' => 'test-token']);

        // Book 10:00-11:00 (before blocked)
        $startTime = $date->copy()->setHour(10)->setMinute(0)->setSecond(0);
        $endTime = $startTime->copy()->addMinutes(60);

        $response = $this->postJson('/api/bookings', [
            'start_time' => $startTime->format('Y-m-d H:i:s'),
            'end_time' => $endTime->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ], [
            'X-Webhook-Token' => 'test-token',
        ]);

        $response->assertStatus(201);
    }

    public function test_can_book_after_blocked_slot(): void
    {
        $date = $this->getNextWeekday();

        // Create blocked slot 10:00-12:00
        BlockedSlot::factory()->create([
            'date' => $date->format('Y-m-d'),
            'start_time' => '10:00',
            'end_time' => '12:00',
        ]);

        config(['services.n8n.webhook_token' => 'test-token']);

        // Book 14:00-15:00 (after blocked)
        $startTime = $date->copy()->setHour(14)->setMinute(0)->setSecond(0);
        $endTime = $startTime->copy()->addMinutes(60);

        $response = $this->postJson('/api/bookings', [
            'start_time' => $startTime->format('Y-m-d H:i:s'),
            'end_time' => $endTime->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ], [
            'X-Webhook-Token' => 'test-token',
        ]);

        $response->assertStatus(201);
    }

    public function test_blocked_slot_shows_in_availability(): void
    {
        $date = $this->getNextWeekday();

        BlockedSlot::factory()->create([
            'date' => $date->format('Y-m-d'),
            'start_time' => '10:00',
            'end_time' => '11:00',
            'reason' => 'Maintenance',
        ]);

        config(['services.n8n.webhook_token' => 'test-token']);

        $response = $this->getJson("/api/availability/{$date->format('Y-m-d')}", [
            'X-Webhook-Token' => 'test-token',
        ]);

        $response->assertStatus(200);

        $slots = $response->json('slots');
        $blockedSlot = collect($slots)->firstWhere('time', '10:00');

        $this->assertEquals('блокиран', $blockedSlot['status']);
    }

    // ==========================================
    // MULTIPLE BLOCKED SLOTS TESTS
    // ==========================================

    public function test_can_create_multiple_blocked_slots_same_day(): void
    {
        $date = $this->getNextWeekday();

        // Morning block
        $this->postJson('/api/admin/blocked-slots', [
            'date' => $date->format('Y-m-d'),
            'start_time' => '09:00',
            'end_time' => '10:00',
            'reason' => 'Morning meeting',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ])->assertStatus(201);

        // Afternoon block
        $this->postJson('/api/admin/blocked-slots', [
            'date' => $date->format('Y-m-d'),
            'start_time' => '14:00',
            'end_time' => '15:00',
            'reason' => 'Afternoon meeting',
        ], [
            'Authorization' => "Bearer {$this->token}",
        ])->assertStatus(201);

        $this->assertDatabaseCount('blocked_slots', 2);
    }

    public function test_deleting_blocked_slot_allows_booking(): void
    {
        $date = $this->getNextWeekday();

        // Create and then delete blocked slot
        $blockedSlot = BlockedSlot::factory()->create([
            'date' => $date->format('Y-m-d'),
            'start_time' => '10:00',
            'end_time' => '11:00',
        ]);

        $this->deleteJson("/api/admin/blocked-slots/{$blockedSlot->id}", [], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        // Now booking should work
        config(['services.n8n.webhook_token' => 'test-token']);

        $startTime = $date->copy()->setHour(10)->setMinute(0)->setSecond(0);
        $endTime = $startTime->copy()->addMinutes(30);

        $response = $this->postJson('/api/bookings', [
            'start_time' => $startTime->format('Y-m-d H:i:s'),
            'end_time' => $endTime->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ], [
            'X-Webhook-Token' => 'test-token',
        ]);

        $response->assertStatus(201);
    }

    // ==========================================
    // REASON LENGTH VALIDATION
    // ==========================================

    public function test_cannot_create_blocked_slot_with_too_long_reason(): void
    {
        $date = $this->getNextWeekday();

        $response = $this->postJson('/api/admin/blocked-slots', [
            'date' => $date->format('Y-m-d'),
            'start_time' => '10:00',
            'end_time' => '11:00',
            'reason' => str_repeat('a', 501),
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('reason');
    }

    public function test_can_create_blocked_slot_with_max_length_reason(): void
    {
        $date = $this->getNextWeekday();

        $response = $this->postJson('/api/admin/blocked-slots', [
            'date' => $date->format('Y-m-d'),
            'start_time' => '10:00',
            'end_time' => '11:00',
            'reason' => str_repeat('a', 500),
        ], [
            'Authorization' => "Bearer {$this->token}",
        ]);

        $response->assertStatus(201);
    }
}
