<?php

namespace Tests\Unit;

use App\Services\CalendarService;
use App\Models\Booking;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CalendarServiceTest extends TestCase
{
    use RefreshDatabase;

    protected CalendarService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new CalendarService();
    }

    // ==========================================
    // generateInvitationIcs() TESTS
    // ==========================================

    public function test_generate_invitation_ics_creates_valid_ics(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->setTime(11, 0),
            'user_name' => 'Test Organizer',
        ]);

        $ics = $this->service->generateInvitationIcs($booking, 'attendee@example.com');

        $this->assertStringContainsString('BEGIN:VCALENDAR', $ics);
        $this->assertStringContainsString('END:VCALENDAR', $ics);
        $this->assertStringContainsString('BEGIN:VEVENT', $ics);
        $this->assertStringContainsString('END:VEVENT', $ics);
    }

    public function test_generate_invitation_ics_includes_method_request(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->setTime(11, 0),
        ]);

        $ics = $this->service->generateInvitationIcs($booking, 'attendee@example.com');

        $this->assertStringContainsString('METHOD:REQUEST', $ics);
    }

    public function test_generate_invitation_ics_includes_attendee(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->setTime(11, 0),
        ]);

        $ics = $this->service->generateInvitationIcs($booking, 'attendee@example.com');

        $this->assertStringContainsString('ATTENDEE', $ics);
        $this->assertStringContainsString('attendee@example.com', $ics);
    }

    public function test_generate_invitation_ics_includes_organizer(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->setTime(11, 0),
            'user_name' => 'Test Organizer',
        ]);

        $ics = $this->service->generateInvitationIcs($booking, 'attendee@example.com');

        $this->assertStringContainsString('ORGANIZER', $ics);
        $this->assertStringContainsString('Test Organizer', $ics);
    }

    public function test_generate_invitation_ics_includes_unique_uid(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->setTime(11, 0),
        ]);

        $ics = $this->service->generateInvitationIcs($booking, 'attendee@example.com');

        $this->assertStringContainsString("UID:booking-{$booking->id}@confirma.app", $ics);
    }

    public function test_generate_invitation_ics_includes_timezone(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->setTime(11, 0),
        ]);

        $ics = $this->service->generateInvitationIcs($booking, 'attendee@example.com');

        $this->assertStringContainsString('TZID:Europe/Sofia', $ics);
        $this->assertStringContainsString('BEGIN:VTIMEZONE', $ics);
    }

    public function test_generate_invitation_ics_status_is_confirmed(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->setTime(11, 0),
        ]);

        $ics = $this->service->generateInvitationIcs($booking, 'attendee@example.com');

        $this->assertStringContainsString('STATUS:CONFIRMED', $ics);
    }

    public function test_generate_invitation_ics_escapes_special_characters(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->setTime(11, 0),
            'user_name' => 'User, with; special\\chars',
        ]);

        $ics = $this->service->generateInvitationIcs($booking, 'attendee@example.com');

        // Should be escaped
        $this->assertStringContainsString('User\, with\; special\\\\chars', $ics);
    }

    // ==========================================
    // generateCancellationIcs() TESTS
    // ==========================================

    public function test_generate_cancellation_ics_creates_valid_ics(): void
    {
        $startTime = Carbon::tomorrow()->setTime(10, 0);
        $endTime = Carbon::tomorrow()->setTime(11, 0);

        $ics = $this->service->generateCancellationIcs('Test User', $startTime, $endTime, 123);

        $this->assertStringContainsString('BEGIN:VCALENDAR', $ics);
        $this->assertStringContainsString('END:VCALENDAR', $ics);
        $this->assertStringContainsString('BEGIN:VEVENT', $ics);
        $this->assertStringContainsString('END:VEVENT', $ics);
    }

    public function test_generate_cancellation_ics_includes_method_cancel(): void
    {
        $startTime = Carbon::tomorrow()->setTime(10, 0);
        $endTime = Carbon::tomorrow()->setTime(11, 0);

        $ics = $this->service->generateCancellationIcs('Test User', $startTime, $endTime, 123);

        $this->assertStringContainsString('METHOD:CANCEL', $ics);
    }

    public function test_generate_cancellation_ics_status_is_cancelled(): void
    {
        $startTime = Carbon::tomorrow()->setTime(10, 0);
        $endTime = Carbon::tomorrow()->setTime(11, 0);

        $ics = $this->service->generateCancellationIcs('Test User', $startTime, $endTime, 123);

        $this->assertStringContainsString('STATUS:CANCELLED', $ics);
    }

    public function test_generate_cancellation_ics_includes_cancelled_in_summary(): void
    {
        $startTime = Carbon::tomorrow()->setTime(10, 0);
        $endTime = Carbon::tomorrow()->setTime(11, 0);

        $ics = $this->service->generateCancellationIcs('Test User', $startTime, $endTime, 123);

        $this->assertStringContainsString('ОТМЕНЕНА', $ics);
    }

    public function test_generate_cancellation_ics_includes_correct_uid(): void
    {
        $startTime = Carbon::tomorrow()->setTime(10, 0);
        $endTime = Carbon::tomorrow()->setTime(11, 0);

        $ics = $this->service->generateCancellationIcs('Test User', $startTime, $endTime, 123);

        $this->assertStringContainsString('UID:booking-123@confirma.app', $ics);
    }

    public function test_generate_cancellation_ics_has_sequence_1(): void
    {
        $startTime = Carbon::tomorrow()->setTime(10, 0);
        $endTime = Carbon::tomorrow()->setTime(11, 0);

        $ics = $this->service->generateCancellationIcs('Test User', $startTime, $endTime, 123);

        $this->assertStringContainsString('SEQUENCE:1', $ics);
    }

    // ==========================================
    // generateGoogleCalendarUrl() TESTS
    // ==========================================

    public function test_generate_google_calendar_url_returns_valid_url(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->setTime(11, 0),
            'user_name' => 'Test User',
        ]);

        $url = $this->service->generateGoogleCalendarUrl($booking);

        $this->assertStringContainsString('https://calendar.google.com/calendar/render', $url);
    }

    public function test_generate_google_calendar_url_includes_action_template(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->setTime(11, 0),
        ]);

        $url = $this->service->generateGoogleCalendarUrl($booking);

        $this->assertStringContainsString('action=TEMPLATE', $url);
    }

    public function test_generate_google_calendar_url_includes_event_title(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->setTime(11, 0),
            'user_name' => 'Test User',
        ]);

        $url = $this->service->generateGoogleCalendarUrl($booking);

        $this->assertStringContainsString('text=', $url);
        $this->assertStringContainsString(urlencode('Test User'), $url);
    }

    public function test_generate_google_calendar_url_includes_dates(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->setTime(11, 0),
        ]);

        $url = $this->service->generateGoogleCalendarUrl($booking);

        $this->assertStringContainsString('dates=', $url);
    }

    public function test_generate_google_calendar_url_includes_timezone(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->setTime(11, 0),
        ]);

        $url = $this->service->generateGoogleCalendarUrl($booking);

        $this->assertStringContainsString('ctz=', $url);
        $this->assertStringContainsString(urlencode('Europe/Sofia'), $url);
    }

    public function test_generate_google_calendar_url_includes_details(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->setTime(11, 0),
            'user_name' => 'Test Organizer',
        ]);

        $url = $this->service->generateGoogleCalendarUrl($booking);

        $this->assertStringContainsString('details=', $url);
    }

    // ==========================================
    // VTIMEZONE TESTS
    // ==========================================

    public function test_vtimezone_includes_standard_and_daylight(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->setTime(11, 0),
        ]);

        $ics = $this->service->generateInvitationIcs($booking, 'test@example.com');

        $this->assertStringContainsString('BEGIN:STANDARD', $ics);
        $this->assertStringContainsString('END:STANDARD', $ics);
        $this->assertStringContainsString('BEGIN:DAYLIGHT', $ics);
        $this->assertStringContainsString('END:DAYLIGHT', $ics);
    }

    public function test_vtimezone_has_correct_offsets(): void
    {
        $booking = Booking::factory()->create([
            'start_time' => Carbon::tomorrow()->setTime(10, 0),
            'end_time' => Carbon::tomorrow()->setTime(11, 0),
        ]);

        $ics = $this->service->generateInvitationIcs($booking, 'test@example.com');

        // EET (winter) is UTC+2
        $this->assertStringContainsString('TZOFFSETTO:+0200', $ics);
        // EEST (summer) is UTC+3
        $this->assertStringContainsString('TZOFFSETTO:+0300', $ics);
    }
}
