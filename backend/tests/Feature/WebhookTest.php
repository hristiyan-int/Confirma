<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\BlockedSlot;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WebhookTest extends TestCase
{
    use RefreshDatabase;

    protected string $webhookToken = 'test-n8n-webhook-token';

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
     * Create webhook booking data
     */
    protected function makeWebhookData(Carbon $date, int $hour, int $minute, int $durationMinutes, string $userName = 'Test User', ?string $source = null): array
    {
        $startTime = $date->copy()->setHour($hour)->setMinute($minute)->setSecond(0);
        $endTime = $startTime->copy()->addMinutes($durationMinutes);

        $data = [
            'start_time' => $startTime->format('Y-m-d H:i:s'),
            'end_time' => $endTime->format('Y-m-d H:i:s'),
            'user_name' => $userName,
        ];

        if ($source) {
            $data['source'] = $source;
        }

        return $data;
    }

    // ==========================================
    // AUTHENTICATION TESTS
    // ==========================================

    public function test_webhook_accepts_valid_webhook_token(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 10, 0, 30);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => 'Резервацията е създадена успешно',
            ]);
    }

    public function test_webhook_rejects_invalid_webhook_token(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 10, 0, 30);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => 'invalid-token',
        ]);

        $response->assertStatus(401)
            ->assertJson([
                'success' => false,
            ]);
    }

    public function test_webhook_accepts_valid_bearer_token(): void
    {
        $user = User::factory()->create();
        $apiKey = $user->createToken('api-key-n8n')->plainTextToken;

        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 10, 0, 30);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'Authorization' => "Bearer {$apiKey}",
        ]);

        $response->assertStatus(201);
    }

    public function test_webhook_rejects_request_without_auth(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 10, 0, 30);

        $response = $this->postJson('/api/webhooks/booking', $data);

        $response->assertStatus(401);
    }

    // ==========================================
    // BOOKING CREATION TESTS
    // ==========================================

    public function test_webhook_creates_booking_successfully(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 10, 0, 60, 'Webhook User');

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201)
            ->assertJsonStructure([
                'success',
                'message',
                'data' => [
                    'booking' => [
                        'id',
                        'start_time',
                        'end_time',
                        'user_name',
                        'source',
                        'created_at',
                    ],
                ],
            ]);

        $this->assertDatabaseHas('bookings', [
            'user_name' => 'Webhook User',
        ]);
    }

    public function test_webhook_includes_source_in_response(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 10, 0, 30, 'Test User', 'n8n');

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'data' => [
                    'booking' => [
                        'source' => 'n8n',
                    ],
                ],
            ]);
    }

    public function test_webhook_defaults_source_to_webhook(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 10, 0, 30);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'data' => [
                    'booking' => [
                        'source' => 'webhook',
                    ],
                ],
            ]);
    }

    // ==========================================
    // UNORTHODOX DURATION TESTS VIA WEBHOOK
    // ==========================================

    public function test_webhook_creates_booking_with_40_minute_duration(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 10, 0, 40);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(40, $booking->start_time->diffInMinutes($booking->end_time));
    }

    public function test_webhook_creates_booking_with_55_minute_duration(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 10, 0, 55);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(55, $booking->start_time->diffInMinutes($booking->end_time));
    }

    public function test_webhook_creates_booking_with_75_minute_duration(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 10, 0, 75);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(75, $booking->start_time->diffInMinutes($booking->end_time));
    }

    public function test_webhook_creates_booking_with_110_minute_duration(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 10, 0, 110);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(110, $booking->start_time->diffInMinutes($booking->end_time));
    }

    // ==========================================
    // VALIDATION TESTS
    // ==========================================

    public function test_webhook_validates_required_fields(): void
    {
        $response = $this->postJson('/api/webhooks/booking', [], [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422);
    }

    public function test_webhook_validates_user_name_min_length(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 10, 0, 30, 'A');

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422);
    }

    public function test_webhook_validates_user_name_format(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 10, 0, 30, 'User@123');

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422);
    }

    public function test_webhook_accepts_cyrillic_names(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 10, 0, 30, 'Георги Иванов');

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);
    }

    public function test_webhook_validates_end_time_after_start_time(): void
    {
        $date = $this->getNextWeekday();
        $startTime = $date->copy()->setHour(11)->setMinute(0);
        $endTime = $date->copy()->setHour(10)->setMinute(0);

        $response = $this->postJson('/api/webhooks/booking', [
            'start_time' => $startTime->format('Y-m-d H:i:s'),
            'end_time' => $endTime->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ], [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422);
    }

    // ==========================================
    // BUSINESS RULES VALIDATION
    // ==========================================

    public function test_webhook_rejects_past_date_booking(): void
    {
        $pastDate = Carbon::yesterday();
        $data = $this->makeWebhookData($pastDate, 10, 0, 30);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422)
            ->assertJson([
                'success' => false,
            ])
            ->assertJsonPath('data.requested_date', $pastDate->format('Y-m-d'));
    }

    public function test_webhook_rejects_weekend_booking_saturday(): void
    {
        $saturday = Carbon::now()->next(Carbon::SATURDAY);
        $data = $this->makeWebhookData($saturday, 10, 0, 30);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => 'Резервациите не са налични през уикендите',
            ]);
    }

    public function test_webhook_rejects_weekend_booking_sunday(): void
    {
        $sunday = Carbon::now()->next(Carbon::SUNDAY);
        $data = $this->makeWebhookData($sunday, 10, 0, 30);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => 'Резервациите не са налични през уикендите',
            ]);
    }

    public function test_webhook_rejects_booking_before_working_hours(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 7, 0, 30);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422)
            ->assertJsonStructure([
                'data' => ['working_hours'],
            ]);
    }

    public function test_webhook_rejects_booking_ending_after_working_hours(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 17, 30, 60);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422)
            ->assertJson([
                'message' => 'Резервацията трябва да завърши до 18:00 часа',
            ]);
    }

    public function test_webhook_rejects_multi_day_booking(): void
    {
        $date = $this->getNextWeekday();
        $startTime = $date->copy()->setHour(17)->setMinute(0);
        $endTime = $date->copy()->addDay()->setHour(9)->setMinute(0);

        $response = $this->postJson('/api/webhooks/booking', [
            'start_time' => $startTime->format('Y-m-d H:i:s'),
            'end_time' => $endTime->format('Y-m-d H:i:s'),
            'user_name' => 'Test User',
        ], [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422)
            ->assertJson([
                'message' => 'Резервацията не може да продължава в друг ден',
            ]);
    }

    // ==========================================
    // CONFLICT DETECTION TESTS
    // ==========================================

    public function test_webhook_rejects_overlapping_booking(): void
    {
        $date = $this->getNextWeekday();

        // Create existing booking
        Booking::factory()->create([
            'start_time' => $date->copy()->setHour(10)->setMinute(0),
            'end_time' => $date->copy()->setHour(11)->setMinute(0),
            'user_name' => 'Existing User',
        ]);

        // Try to book overlapping slot
        $data = $this->makeWebhookData($date, 10, 30, 60);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => 'Има припокриване с друга резервация в този период',
            ])
            ->assertJsonStructure([
                'data' => [
                    'overlapping_booking' => [
                        'id',
                        'user_name',
                        'start_time',
                        'end_time',
                    ],
                ],
            ]);
    }

    public function test_webhook_rejects_booking_in_blocked_slot(): void
    {
        $date = $this->getNextWeekday();

        // Create blocked slot
        BlockedSlot::factory()->create([
            'date' => $date->format('Y-m-d'),
            'start_time' => '10:00',
            'end_time' => '12:00',
            'reason' => 'Maintenance',
        ]);

        $data = $this->makeWebhookData($date, 10, 30, 30);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => 'Част от периода е блокирана',
            ])
            ->assertJsonStructure([
                'data' => [
                    'blocked_slot' => [
                        'date',
                        'time_range',
                        'reason',
                    ],
                ],
            ]);
    }

    public function test_webhook_allows_adjacent_booking(): void
    {
        $date = $this->getNextWeekday();

        // Create existing booking 10:00-10:30
        Booking::factory()->create([
            'start_time' => $date->copy()->setHour(10)->setMinute(0),
            'end_time' => $date->copy()->setHour(10)->setMinute(30),
        ]);

        // Book 10:30-11:00 (adjacent)
        $data = $this->makeWebhookData($date, 10, 30, 30);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);
    }

    // ==========================================
    // ERROR RESPONSE FORMAT TESTS
    // ==========================================

    public function test_webhook_error_response_includes_data(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 7, 0, 30);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(422)
            ->assertJsonStructure([
                'success',
                'message',
                'data',
            ]);
    }

    public function test_webhook_success_response_format(): void
    {
        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 10, 0, 30, 'Test User', 'slack');

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201)
            ->assertJsonStructure([
                'success',
                'message',
                'data' => [
                    'booking' => [
                        'id',
                        'start_time',
                        'end_time',
                        'user_name',
                        'source',
                        'created_at',
                    ],
                ],
            ]);
    }

    // ==========================================
    // EDGE CASES
    // ==========================================

    public function test_webhook_handles_full_day_booking(): void
    {
        $date = $this->getNextWeekday();
        // 8:30 to 18:00
        $data = $this->makeWebhookData($date, 8, 30, 570);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals('08:30:00', $booking->start_time->format('H:i:s'));
        $this->assertEquals('18:00:00', $booking->end_time->format('H:i:s'));
    }

    public function test_webhook_handles_minimum_duration_booking(): void
    {
        $date = $this->getNextWeekday();
        // 5 minute booking
        $data = $this->makeWebhookData($date, 10, 0, 5);

        $response = $this->postJson('/api/webhooks/booking', $data, [
            'X-Webhook-Token' => $this->webhookToken,
        ]);

        $response->assertStatus(201);

        $booking = Booking::first();
        $this->assertEquals(5, $booking->start_time->diffInMinutes($booking->end_time));
    }

    public function test_webhook_handles_various_sources(): void
    {
        $date = $this->getNextWeekday();
        $sources = ['n8n', 'slack', 'api', 'teams', 'custom-integration'];
        $names = ['Ivan Petrov', 'Maria Ivanova', 'Georgi Dimitrov', 'Anna Petrova', 'Petar Georgiev'];

        foreach ($sources as $index => $source) {
            $data = $this->makeWebhookData($date, 10 + $index, 0, 30, $names[$index], $source);

            $response = $this->postJson('/api/webhooks/booking', $data, [
                'X-Webhook-Token' => $this->webhookToken,
            ]);

            $response->assertStatus(201)
                ->assertJsonPath('data.booking.source', $source);
        }
    }

    public function test_webhook_bearer_token_updates_last_used_at(): void
    {
        $user = User::factory()->create();
        $tokenObj = $user->createToken('api-key-n8n');
        $apiKey = $tokenObj->plainTextToken;

        $this->assertNull($tokenObj->accessToken->fresh()->last_used_at);

        $date = $this->getNextWeekday();
        $data = $this->makeWebhookData($date, 10, 0, 30);

        $this->postJson('/api/webhooks/booking', $data, [
            'Authorization' => "Bearer {$apiKey}",
        ]);

        $this->assertNotNull($tokenObj->accessToken->fresh()->last_used_at);
    }
}
