<?php

namespace App\Services;

use App\Models\Booking;
use Carbon\Carbon;

class CalendarService
{
    /**
     * Generate ICS calendar content for a booking invitation
     *
     * @param Booking $booking
     * @param string $recipientEmail
     * @return string
     */
    public function generateInvitationIcs(Booking $booking, string $recipientEmail): string
    {
        $uid = $this->generateUid($booking);
        $now = Carbon::now()->format('Ymd\THis');
        $start = $booking->start_time->format('Ymd\THis');
        $end = $booking->end_time->format('Ymd\THis');

        $organizerName = $this->escapeIcsText($booking->user_name);
        $summary = $this->escapeIcsText("Среща с {$booking->user_name}");
        $description = $this->escapeIcsText(
            "Среща организирана от {$booking->user_name}\\n" .
            "Дата: {$booking->start_time->format('d.m.Y')}\\n" .
            "Час: {$booking->start_time->format('H:i')} - {$booking->end_time->format('H:i')}"
        );

        $ics = "BEGIN:VCALENDAR\r\n";
        $ics .= "VERSION:2.0\r\n";
        $ics .= "PRODID:-//Confirma//Booking System//BG\r\n";
        $ics .= "CALSCALE:GREGORIAN\r\n";
        $ics .= "METHOD:REQUEST\r\n";
        $ics .= $this->getVTimezone();
        $ics .= "BEGIN:VEVENT\r\n";
        $ics .= "UID:{$uid}\r\n";
        $ics .= "DTSTAMP:{$now}\r\n";
        $ics .= "DTSTART;TZID=Europe/Sofia:{$start}\r\n";
        $ics .= "DTEND;TZID=Europe/Sofia:{$end}\r\n";
        $ics .= "SUMMARY:{$summary}\r\n";
        $ics .= "DESCRIPTION:{$description}\r\n";
        $ics .= "ORGANIZER;CN={$organizerName}:mailto:noreply@confirma.app\r\n";
        $ics .= "ATTENDEE;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:{$recipientEmail}\r\n";
        $ics .= "STATUS:CONFIRMED\r\n";
        $ics .= "SEQUENCE:0\r\n";
        $ics .= "END:VEVENT\r\n";
        $ics .= "END:VCALENDAR\r\n";

        return $ics;
    }

    /**
     * Generate ICS calendar content for a booking cancellation
     *
     * @param string $organizerName
     * @param Carbon $startTime
     * @param Carbon $endTime
     * @param int $bookingId
     * @return string
     */
    public function generateCancellationIcs(
        string $organizerName,
        Carbon $startTime,
        Carbon $endTime,
        int $bookingId
    ): string {
        $uid = "booking-{$bookingId}@confirma.app";
        $now = Carbon::now()->format('Ymd\THis');
        $start = $startTime->copy()->format('Ymd\THis');
        $end = $endTime->copy()->format('Ymd\THis');

        $organizerNameEscaped = $this->escapeIcsText($organizerName);
        $summary = $this->escapeIcsText("ОТМЕНЕНА: Среща с {$organizerName}");

        $ics = "BEGIN:VCALENDAR\r\n";
        $ics .= "VERSION:2.0\r\n";
        $ics .= "PRODID:-//Confirma//Booking System//BG\r\n";
        $ics .= "CALSCALE:GREGORIAN\r\n";
        $ics .= "METHOD:CANCEL\r\n";
        $ics .= $this->getVTimezone();
        $ics .= "BEGIN:VEVENT\r\n";
        $ics .= "UID:{$uid}\r\n";
        $ics .= "DTSTAMP:{$now}\r\n";
        $ics .= "DTSTART;TZID=Europe/Sofia:{$start}\r\n";
        $ics .= "DTEND;TZID=Europe/Sofia:{$end}\r\n";
        $ics .= "SUMMARY:{$summary}\r\n";
        $ics .= "ORGANIZER;CN={$organizerNameEscaped}:mailto:noreply@confirma.app\r\n";
        $ics .= "STATUS:CANCELLED\r\n";
        $ics .= "SEQUENCE:1\r\n";
        $ics .= "END:VEVENT\r\n";
        $ics .= "END:VCALENDAR\r\n";

        return $ics;
    }

    /**
     * Generate a Google Calendar URL for adding an event
     *
     * @param Booking $booking
     * @return string
     */
    public function generateGoogleCalendarUrl(Booking $booking): string
    {
        // Use local time format without Z suffix for Google Calendar
        $start = $booking->start_time->format('Ymd\THis');
        $end = $booking->end_time->format('Ymd\THis');

        // Use Europe/Sofia timezone for Bulgarian booking system
        $timezone = 'Europe/Sofia';

        $params = [
            'action' => 'TEMPLATE',
            'text' => "Среща с {$booking->user_name}",
            'dates' => "{$start}/{$end}",
            'details' => "Среща организирана от {$booking->user_name}\nДата: {$booking->start_time->format('d.m.Y')}\nЧас: {$booking->start_time->format('H:i')} - {$booking->end_time->format('H:i')}",
            'ctz' => $timezone,
        ];

        return 'https://calendar.google.com/calendar/render?' . http_build_query($params);
    }

    /**
     * Generate a unique identifier for the calendar event
     *
     * @param Booking $booking
     * @return string
     */
    protected function generateUid(Booking $booking): string
    {
        return "booking-{$booking->id}@confirma.app";
    }

    /**
     * Escape text for ICS format
     *
     * @param string $text
     * @return string
     */
    protected function escapeIcsText(string $text): string
    {
        $text = str_replace('\\', '\\\\', $text);
        $text = str_replace(',', '\,', $text);
        $text = str_replace(';', '\;', $text);
        $text = str_replace("\n", '\\n', $text);
        return $text;
    }

    /**
     * Generate VTIMEZONE component for Europe/Sofia
     *
     * @return string
     */
    protected function getVTimezone(): string
    {
        $tz = "BEGIN:VTIMEZONE\r\n";
        $tz .= "TZID:Europe/Sofia\r\n";
        $tz .= "X-LIC-LOCATION:Europe/Sofia\r\n";
        // Standard time (winter): EET = UTC+2
        $tz .= "BEGIN:STANDARD\r\n";
        $tz .= "DTSTART:19701025T040000\r\n";
        $tz .= "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU\r\n";
        $tz .= "TZOFFSETFROM:+0300\r\n";
        $tz .= "TZOFFSETTO:+0200\r\n";
        $tz .= "TZNAME:EET\r\n";
        $tz .= "END:STANDARD\r\n";
        // Daylight saving time (summer): EEST = UTC+3
        $tz .= "BEGIN:DAYLIGHT\r\n";
        $tz .= "DTSTART:19700329T030000\r\n";
        $tz .= "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU\r\n";
        $tz .= "TZOFFSETFROM:+0200\r\n";
        $tz .= "TZOFFSETTO:+0300\r\n";
        $tz .= "TZNAME:EEST\r\n";
        $tz .= "END:DAYLIGHT\r\n";
        $tz .= "END:VTIMEZONE\r\n";

        return $tz;
    }
}
