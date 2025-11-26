<?php

namespace Tests\Unit;

use App\Models\AuditLog;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuditLogModelTest extends TestCase
{
    use RefreshDatabase;

    // ==========================================
    // LOG METHOD TESTS
    // ==========================================

    public function test_log_creates_audit_log_entry(): void
    {
        $log = AuditLog::log(
            action: 'create',
            entityType: 'Booking',
            entityId: 1,
            userId: null,
            userName: 'Test User',
            details: 'Created a booking',
            ipAddress: '127.0.0.1'
        );

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'create',
            'entity_type' => 'Booking',
            'entity_id' => 1,
            'user_name' => 'Test User',
            'details' => 'Created a booking',
            'ip_address' => '127.0.0.1',
        ]);
    }

    public function test_log_returns_audit_log_instance(): void
    {
        $log = AuditLog::log(
            action: 'create',
            entityType: 'Booking'
        );

        $this->assertInstanceOf(AuditLog::class, $log);
        $this->assertNotNull($log->id);
    }

    public function test_log_allows_null_optional_parameters(): void
    {
        $log = AuditLog::log(
            action: 'delete',
            entityType: 'User'
        );

        $this->assertNull($log->entity_id);
        $this->assertNull($log->user_id);
        $this->assertNull($log->user_name);
        $this->assertNull($log->details);
        $this->assertNull($log->ip_address);
    }

    public function test_log_stores_user_id_when_provided(): void
    {
        $user = User::factory()->create();

        $log = AuditLog::log(
            action: 'update',
            entityType: 'Booking',
            entityId: 1,
            userId: $user->id,
            userName: $user->username
        );

        $this->assertEquals($user->id, $log->user_id);
        $this->assertEquals($user->username, $log->user_name);
    }

    // ==========================================
    // RELATIONSHIP TESTS
    // ==========================================

    public function test_audit_log_belongs_to_user(): void
    {
        $user = User::factory()->create();

        $log = AuditLog::log(
            action: 'create',
            entityType: 'Booking',
            entityId: 1,
            userId: $user->id,
            userName: $user->username
        );

        $this->assertEquals($user->id, $log->user->id);
        $this->assertEquals($user->username, $log->user->username);
    }

    public function test_audit_log_user_can_be_null(): void
    {
        $log = AuditLog::log(
            action: 'create',
            entityType: 'Booking',
            entityId: 1,
            userId: null,
            userName: 'Public User'
        );

        $this->assertNull($log->user);
    }

    // ==========================================
    // ATTRIBUTE CASTING TESTS
    // ==========================================

    public function test_created_at_is_cast_to_datetime(): void
    {
        $log = AuditLog::log(
            action: 'create',
            entityType: 'Booking'
        );

        $this->assertInstanceOf(Carbon::class, $log->created_at);
    }

    // ==========================================
    // QUERY TESTS
    // ==========================================

    public function test_can_query_by_action(): void
    {
        AuditLog::log(action: 'create', entityType: 'Booking');
        AuditLog::log(action: 'update', entityType: 'Booking');
        AuditLog::log(action: 'create', entityType: 'User');

        $createLogs = AuditLog::where('action', 'create')->get();

        $this->assertCount(2, $createLogs);
    }

    public function test_can_query_by_entity_type(): void
    {
        AuditLog::log(action: 'create', entityType: 'Booking');
        AuditLog::log(action: 'update', entityType: 'Booking');
        AuditLog::log(action: 'create', entityType: 'User');

        $bookingLogs = AuditLog::where('entity_type', 'Booking')->get();

        $this->assertCount(2, $bookingLogs);
    }

    public function test_can_query_by_date_range(): void
    {
        AuditLog::log(action: 'create', entityType: 'Booking');

        $today = Carbon::today();
        $logsToday = AuditLog::whereDate('created_at', $today)->get();

        $this->assertCount(1, $logsToday);
    }

    public function test_can_filter_by_user_id(): void
    {
        $user = User::factory()->create();

        AuditLog::log(
            action: 'create',
            entityType: 'Booking',
            entityId: 1,
            userId: $user->id
        );
        AuditLog::log(
            action: 'create',
            entityType: 'Booking',
            entityId: 2,
            userId: null
        );

        $userLogs = AuditLog::where('user_id', $user->id)->get();

        $this->assertCount(1, $userLogs);
    }

    // ==========================================
    // ACTION TYPES TESTS
    // ==========================================

    public function test_log_supports_create_action(): void
    {
        $log = AuditLog::log(action: 'create', entityType: 'Booking');
        $this->assertEquals('create', $log->action);
    }

    public function test_log_supports_update_action(): void
    {
        $log = AuditLog::log(action: 'update', entityType: 'Booking');
        $this->assertEquals('update', $log->action);
    }

    public function test_log_supports_delete_action(): void
    {
        $log = AuditLog::log(action: 'delete', entityType: 'Booking');
        $this->assertEquals('delete', $log->action);
    }

    // ==========================================
    // ENTITY TYPES TESTS
    // ==========================================

    public function test_log_supports_booking_entity_type(): void
    {
        $log = AuditLog::log(action: 'create', entityType: 'Booking');
        $this->assertEquals('Booking', $log->entity_type);
    }

    public function test_log_supports_user_entity_type(): void
    {
        $log = AuditLog::log(action: 'create', entityType: 'User');
        $this->assertEquals('User', $log->entity_type);
    }

    public function test_log_supports_blocked_slot_entity_type(): void
    {
        $log = AuditLog::log(action: 'create', entityType: 'BlockedSlot');
        $this->assertEquals('BlockedSlot', $log->entity_type);
    }
}
