<?php

namespace App\Mail;

use App\Models\Booking;
use App\Services\CalendarService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class BookingInvitation extends Mailable
{
    use Queueable, SerializesModels;

    public Booking $booking;
    public string $organizerName;
    public string $startTime;
    public string $endTime;
    public string $date;
    public string $duration;
    public string $googleCalendarUrl;
    protected string $recipientEmail;

    /**
     * Create a new message instance.
     */
    public function __construct(Booking $booking, string $recipientEmail = '')
    {
        $this->booking = $booking;
        $this->recipientEmail = $recipientEmail;
        $this->organizerName = $booking->user_name;
        $this->startTime = $booking->start_time->format('H:i');
        $this->endTime = $booking->end_time ? $booking->end_time->format('H:i') : '';
        $this->date = $booking->start_time->format('d.m.Y');
        $this->duration = $booking->duration ? $booking->duration . ' мин.' : '';

        // Generate Google Calendar URL
        $calendarService = new CalendarService();
        $this->googleCalendarUrl = $calendarService->generateGoogleCalendarUrl($booking);
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Покана за среща - {$this->date} в {$this->startTime}",
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.booking-invitation',
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, \Illuminate\Mail\Mailables\Attachment>
     */
    public function attachments(): array
    {
        $calendarService = new CalendarService();
        $icsContent = $calendarService->generateInvitationIcs($this->booking, $this->recipientEmail);

        return [
            Attachment::fromData(fn () => $icsContent, 'invite.ics')
                ->withMime('text/calendar; method=REQUEST'),
        ];
    }
}
