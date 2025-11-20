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
        SseController::broadcastEvent('booking.created', [
            'id' => $event->booking->id,
            'start_time' => $event->booking->start_time,
            'user_name' => $event->booking->user_name,
            'created_at' => $event->booking->created_at->toIso8601String(),
        ]);
    }

    /**
     * Handle BookingUpdated event
     */
    public function handleBookingUpdated(BookingUpdated $event)
    {
        SseController::broadcastEvent('booking.updated', [
            'id' => $event->booking->id,
            'start_time' => $event->booking->start_time,
            'user_name' => $event->booking->user_name,
            'updated_at' => $event->booking->updated_at->toIso8601String(),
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
