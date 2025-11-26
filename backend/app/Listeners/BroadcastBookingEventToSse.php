<?php

namespace App\Listeners;

use App\Events\BookingCreated;
use App\Events\BookingUpdated;
use App\Events\BookingDeleted;
use App\Http\Controllers\Api\SseController;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Queue\InteractsWithQueue;

class BroadcastBookingEventToSse
{
    /**
     * Handle BookingCreated event
     */
    public function handleBookingCreated(BookingCreated $event)
    {
        $booking = $event->booking;
        SseController::broadcastEvent('booking.created', [
            'id' => $booking->id,
            'start_time' => $booking->start_time instanceof \Carbon\Carbon
                ? $booking->start_time->format('Y-m-d H:i:s')
                : $booking->start_time,
            'end_time' => $booking->end_time
                ? ($booking->end_time instanceof \Carbon\Carbon
                    ? $booking->end_time->format('Y-m-d H:i:s')
                    : $booking->end_time)
                : null,
            'user_name' => $booking->user_name,
            'created_at' => $booking->created_at->format('Y-m-d H:i:s'),
        ]);
    }

    /**
     * Handle BookingUpdated event
     */
    public function handleBookingUpdated(BookingUpdated $event)
    {
        $booking = $event->booking;
        SseController::broadcastEvent('booking.updated', [
            'id' => $booking->id,
            'start_time' => $booking->start_time instanceof \Carbon\Carbon
                ? $booking->start_time->format('Y-m-d H:i:s')
                : $booking->start_time,
            'end_time' => $booking->end_time
                ? ($booking->end_time instanceof \Carbon\Carbon
                    ? $booking->end_time->format('Y-m-d H:i:s')
                    : $booking->end_time)
                : null,
            'user_name' => $booking->user_name,
            'updated_at' => $booking->updated_at->format('Y-m-d H:i:s'),
        ]);
    }

    /**
     * Handle BookingDeleted event
     */
    public function handleBookingDeleted(BookingDeleted $event)
    {
        SseController::broadcastEvent('booking.deleted', [
            'id' => $event->bookingId,
            'start_time' => $event->startTime,
            'user_name' => $event->userName,
        ]);
    }

    /**
     * Register the listeners for the subscriber.
     */
    public function subscribe($events)
    {
        return [
            BookingCreated::class => 'handleBookingCreated',
            BookingUpdated::class => 'handleBookingUpdated',
            BookingDeleted::class => 'handleBookingDeleted',
        ];
    }
}
