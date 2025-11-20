<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\BlockedSlot;
use Carbon\Carbon;

class AvailabilityService
{
    /**
     * Get 30-minute slots for a given date (8:30AM-6PM)
     *
     * @param Carbon|string $date
     * @return array
     */
    public function getHourlySlots($date): array
    {
        $dateObj = $date instanceof Carbon ? $date : Carbon::parse($date);
        $dateObj = $dateObj->startOfDay();

        $slots = [];
        $slotIndex = 0;
        for ($hour = 8; $hour <= 18; $hour++) {
            // For hour 8, only generate 8:30 (not 8:00)
            // For hour 18, only generate 18:00 (not 18:30)
            if ($hour == 8) {
                $minuteSlots = [30];
            } elseif ($hour == 18) {
                $minuteSlots = [0];
            } else {
                $minuteSlots = [0, 30];
            }

            foreach ($minuteSlots as $minute) {
                $slotTime = $dateObj->copy()->setHour($hour)->setMinute($minute)->setSecond(0);

                $slots[] = [
                    'hour' => $slotIndex,
                    'time' => $slotTime->format('H:i'),
                    'datetime' => $slotTime->format('Y-m-d H:i:s'),
                    'slot_time' => $slotTime,
                ];

                $slotIndex++;
            }
        }

        return $slots;
    }

    /**
     * Check availability for a specific date
     * Returns slots with their status (available, reserved, blocked)
     *
     * @param Carbon|string $date
     * @return array
     */
    public function checkAvailability($date): array
    {
        $dateObj = $date instanceof Carbon ? $date : Carbon::parse($date);
        $dateObj = $dateObj->startOfDay();

        $slots = $this->getHourlySlots($dateObj);

        // Get all bookings for this date (or that overlap with this date)
        $bookings = Booking::where(function ($query) use ($dateObj) {
            $query->whereDate('start_time', $dateObj)
                  ->orWhere(function ($q) use ($dateObj) {
                      // Also get bookings that started yesterday but end today
                      $q->whereDate('start_time', '<', $dateObj)
                        ->whereDate('end_time', '>=', $dateObj);
                  });
        })->get();

        // Get all blocked slots for this date
        $blockedSlots = BlockedSlot::whereDate('date', $dateObj)->get();

        foreach ($slots as &$slot) {
            $hour = $slot['hour'];
            $timeOnly = $slot['time'];
            $slotDateTime = $slot['slot_time']; // Carbon instance of this slot's exact datetime

            // Check if this slot falls within any booking's time range
            $booking = $bookings->first(function ($booking) use ($slotDateTime) {
                // Check if slot time is >= start_time and < end_time
                if ($booking->end_time) {
                    // New bookings with end_time
                    return $slotDateTime >= $booking->start_time && $slotDateTime < $booking->end_time;
                } else {
                    // Old bookings without end_time (exact match only)
                    return $slotDateTime->equalTo($booking->start_time);
                }
            });

            // Check if slot is blocked
            $isBlocked = $blockedSlots->first(function ($blockedSlot) use ($timeOnly) {
                return $blockedSlot->start_time <= $timeOnly && $blockedSlot->end_time > $timeOnly;
            });

            // Set status
            if ($isBlocked) {
                $slot['status'] = 'блокиран';
                $slot['booking'] = null;
                $slot['blocked_reason'] = $isBlocked->reason;
            } elseif ($booking) {
                $slot['status'] = 'резервиран';
                $slot['booking'] = [
                    'id' => $booking->id,
                    'user_name' => $booking->user_name,
                    'start_time' => $booking->start_time->format('Y-m-d H:i:s'),
                    'end_time' => $booking->end_time ? $booking->end_time->format('Y-m-d H:i:s') : null,
                ];
            } else {
                $slot['status'] = 'свободен';
                $slot['booking'] = null;
            }

            // Remove slot_time from response
            unset($slot['slot_time']);
        }

        return $slots;
    }

    /**
     * Check if a specific slot is blocked
     *
     * @param Carbon $datetime
     * @return bool
     */
    public function isSlotBlocked(Carbon $datetime): bool
    {
        $timeOnly = $datetime->format('H:i');

        return BlockedSlot::whereDate('date', $datetime)
            ->where('start_time', '<=', $timeOnly)
            ->where('end_time', '>', $timeOnly)
            ->exists();
    }

    /**
     * Check if a specific slot is already booked
     *
     * @param Carbon $datetime
     * @param int|null $excludeBookingId
     * @return bool
     */
    public function isSlotBooked(Carbon $datetime, ?int $excludeBookingId = null): bool
    {
        $query = Booking::where('start_time', $datetime);

        if ($excludeBookingId) {
            $query->where('id', '!=', $excludeBookingId);
        }

        return $query->exists();
    }

    /**
     * Check if a booking can be made at a specific time
     *
     * @param Carbon $datetime
     * @param int|null $excludeBookingId
     * @return array ['can_book' => bool, 'reason' => string|null]
     */
    public function canBook(Carbon $datetime, ?int $excludeBookingId = null): array
    {
        // Check working hours (8:30 - 18:00, 30-minute slots)
        $hour = $datetime->hour;
        $minute = $datetime->minute;

        if ($hour < 8 || ($hour == 8 && $minute < 30) || $hour > 18 || ($hour == 18 && $minute > 0)) {
            return [
                'can_book' => false,
                'reason' => 'Booking must be within working hours (8:30 AM - 6:00 PM)',
            ];
        }

        // Check if minute is valid (0 or 30, except 8:00 and 18:30 which are not allowed)
        if ($minute !== 0 && $minute !== 30) {
            return [
                'can_book' => false,
                'reason' => 'Bookings must be on 30-minute intervals',
            ];
        }

        // Check if blocked
        if ($this->isSlotBlocked($datetime)) {
            return [
                'can_book' => false,
                'reason' => 'This time slot is blocked',
            ];
        }

        // Check if already booked
        if ($this->isSlotBooked($datetime, $excludeBookingId)) {
            return [
                'can_book' => false,
                'reason' => 'This time slot is already booked',
            ];
        }

        return [
            'can_book' => true,
            'reason' => null,
        ];
    }
}
