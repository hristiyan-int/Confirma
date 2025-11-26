<?php

namespace App\Mail;

use App\Services\CalendarService;
use Carbon\Carbon;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class BookingCancellation extends Mailable
{
    use Queueable, SerializesModels;

    public string $organizerName;
    public string $startTime;
    public string $endTime;
    public string $date;
    public string $duration;
    protected int $bookingId;
    protected Carbon $startDateTime;
    protected Carbon $endDateTime;

    /**
     * Create a new message instance.
     */
    public function __construct(
        string $organizerName,
        string $startTime,
        string $endTime,
        string $date,
        string $duration = '',
        int $bookingId = 0,
        ?Carbon $startDateTime = null,
        ?Carbon $endDateTime = null
    ) {
        $this->organizerName = $organizerName;
        $this->startTime = $startTime;
        $this->endTime = $endTime;
        $this->date = $date;
        $this->duration = $duration;
        $this->bookingId = $bookingId;

        // Parse date and time if Carbon objects not provided
        if ($startDateTime && $endDateTime) {
            $this->startDateTime = $startDateTime;
            $this->endDateTime = $endDateTime;
        } else {
            // Parse from date and time strings (format: dd.mm.yyyy and HH:mm)
            $dateParts = explode('.', $date);
            if (count($dateParts) === 3) {
                $dateStr = "{$dateParts[2]}-{$dateParts[1]}-{$dateParts[0]}";
                $this->startDateTime = Carbon::parse("{$dateStr} {$startTime}:00");
                $this->endDateTime = Carbon::parse("{$dateStr} {$endTime}:00");
            } else {
                $this->startDateTime = Carbon::now();
                $this->endDateTime = Carbon::now()->addHour();
            }
        }
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Отменена среща - {$this->date} в {$this->startTime}",
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.booking-cancellation',
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, \Illuminate\Mail\Mailables\Attachment>
     */
    public function attachments(): array
    {
        if ($this->bookingId === 0) {
            return [];
        }

        $calendarService = new CalendarService();
        $icsContent = $calendarService->generateCancellationIcs(
            $this->organizerName,
            $this->startDateTime,
            $this->endDateTime,
            $this->bookingId
        );

        return [
            Attachment::fromData(fn () => $icsContent, 'cancel.ics')
                ->withMime('text/calendar; method=CANCEL'),
        ];
    }
}
