<?php

namespace App\Mail;

use App\Models\Booking;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

class EmailService
{
    /**
     * Send booking invitation emails to all invitees
     *
     * @param Booking $booking The booking instance
     * @param array $inviteeEmails Array of email addresses
     * @return array Result with success count and any errors
     */
    public function sendBookingInvitations(Booking $booking, array $inviteeEmails): array
    {
        $results = [
            'total' => count($inviteeEmails),
            'sent' => 0,
            'failed' => 0,
            'errors' => [],
        ];

        if (empty($inviteeEmails)) {
            return $results;
        }

        foreach ($inviteeEmails as $email) {
            try {
                $this->sendInvitation($booking, $email);
                $results['sent']++;

                Log::info("Booking invitation sent", [
                    'booking_id' => $booking->id,
                    'recipient' => $email,
                    'organizer' => $booking->user_name,
                ]);
            } catch (\Exception $e) {
                $results['failed']++;
                $results['errors'][] = [
                    'email' => $email,
                    'error' => $e->getMessage(),
                ];

                Log::error("Failed to send booking invitation", [
                    'booking_id' => $booking->id,
                    'recipient' => $email,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        return $results;
    }

    /**
     * Send a single invitation email
     *
     * @param Booking $booking
     * @param string $email
     * @return void
     */
    protected function sendInvitation(Booking $booking, string $email): void
    {
        Mail::to($email)->send(new BookingInvitation($booking, $email));
    }

    /**
     * Validate an array of email addresses
     *
     * @param array $emails
     * @return array Valid emails only
     */
    public function validateEmails(array $emails): array
    {
        return array_filter($emails, function ($email) {
            return filter_var(trim($email), FILTER_VALIDATE_EMAIL) !== false;
        });
    }

    /**
     * Normalize email addresses (trim, lowercase)
     *
     * @param array $emails
     * @return array Normalized emails
     */
    public function normalizeEmails(array $emails): array
    {
        return array_map(function ($email) {
            return strtolower(trim($email));
        }, $emails);
    }

    /**
     * Process and send invitations for a booking
     * This is the main method to be called from controllers
     *
     * @param Booking $booking
     * @param array $inviteeEmails
     * @return array
     */
    public function processBookingInvitations(Booking $booking, array $inviteeEmails): array
    {
        // Normalize and validate emails
        $normalizedEmails = $this->normalizeEmails($inviteeEmails);
        $validEmails = $this->validateEmails($normalizedEmails);

        // Remove duplicates
        $uniqueEmails = array_unique($validEmails);

        // Send invitations
        return $this->sendBookingInvitations($booking, $uniqueEmails);
    }

    /**
     * Send cancellation emails to all invitees
     *
     * @param string $organizerName
     * @param string $startTime
     * @param string $endTime
     * @param string $date
     * @param array $inviteeEmails
     * @param string $duration
     * @param int $bookingId
     * @param \Carbon\Carbon|null $startDateTime
     * @param \Carbon\Carbon|null $endDateTime
     * @return array
     */
    public function sendCancellationEmails(
        string $organizerName,
        string $startTime,
        string $endTime,
        string $date,
        array $inviteeEmails,
        string $duration = '',
        int $bookingId = 0,
        ?\Carbon\Carbon $startDateTime = null,
        ?\Carbon\Carbon $endDateTime = null
    ): array {
        $results = [
            'total' => count($inviteeEmails),
            'sent' => 0,
            'failed' => 0,
            'errors' => [],
        ];

        if (empty($inviteeEmails)) {
            return $results;
        }

        foreach ($inviteeEmails as $email) {
            try {
                Mail::to($email)->send(new BookingCancellation(
                    $organizerName,
                    $startTime,
                    $endTime,
                    $date,
                    $duration,
                    $bookingId,
                    $startDateTime,
                    $endDateTime
                ));
                $results['sent']++;

                Log::info("Booking cancellation sent", [
                    'recipient' => $email,
                    'organizer' => $organizerName,
                    'date' => $date,
                ]);
            } catch (\Exception $e) {
                $results['failed']++;
                $results['errors'][] = [
                    'email' => $email,
                    'error' => $e->getMessage(),
                ];

                Log::error("Failed to send booking cancellation", [
                    'recipient' => $email,
                    'organizer' => $organizerName,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        return $results;
    }

    /**
     * Process and send cancellation notifications for a booking
     *
     * @param Booking $booking
     * @return array
     */
    public function processBookingCancellation(Booking $booking): array
    {
        $inviteeEmails = $booking->invitee_emails ?? [];

        if (empty($inviteeEmails)) {
            return [
                'total' => 0,
                'sent' => 0,
                'failed' => 0,
                'errors' => [],
            ];
        }

        return $this->sendCancellationEmails(
            $booking->user_name,
            $booking->start_time->format('H:i'),
            $booking->end_time ? $booking->end_time->format('H:i') : '',
            $booking->start_time->format('d.m.Y'),
            $inviteeEmails,
            $booking->duration ? $booking->duration . ' мин.' : '',
            $booking->id,
            $booking->start_time,
            $booking->end_time
        );
    }
}
