<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\BlockedSlot;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Exceptions\BookingConflictException;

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
                    'invitee_emails' => $booking->invitee_emails ?? [],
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
     * Uses half-open intervals [start, end) - adjacent bookings are allowed
     *
     * @param Carbon $datetime
     * @param int|null $excludeBookingId
     * @return bool
     */
    public function isSlotBooked(Carbon $datetime, ?int $excludeBookingId = null): bool
    {
        $slotEnd = $datetime->copy()->addMinutes(30);

        $query = Booking::where(function ($q) use ($datetime, $slotEnd) {
            $q->where(function ($q2) use ($datetime, $slotEnd) {
                // Bookings with end_time: overlap if start < slot_end AND end > slot_start
                $q2->whereNotNull('end_time')
                   ->where('start_time', '<', $slotEnd)
                   ->where('end_time', '>', $datetime);
            })->orWhere(function ($q2) use ($datetime) {
                // Legacy bookings without end_time: exact start_time match
                $q2->whereNull('end_time')
                   ->where('start_time', $datetime);
            });
        });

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
        // Check if booking date is in the past
        if ($datetime->copy()->startOfDay()->lt(Carbon::today())) {
            return [
                'can_book' => false,
                'reason' => 'Датата на резервацията не може да бъде в миналото',
            ];
        }

        // Check if booking time is in the past (for today)
        if ($datetime->lt(Carbon::now())) {
            return [
                'can_book' => false,
                'reason' => 'Не може да резервирате минали часове',
            ];
        }

        // Check if booking is on a weekend
        if ($datetime->isWeekend()) {
            return [
                'can_book' => false,
                'reason' => 'Резервациите не са налични през уикендите',
            ];
        }

        // Check working hours (8:30 - 18:00, 30-minute slots)
        $hour = $datetime->hour;
        $minute = $datetime->minute;

        if ($hour < 8 || ($hour == 8 && $minute < 30) || $hour > 18 || ($hour == 18 && $minute > 0)) {
            return [
                'can_book' => false,
                'reason' => 'Резервацията трябва да бъде в работно време (8:30 - 18:00)',
            ];
        }

        // Check if minute is valid (0 or 30, except 8:00 and 18:30 which are not allowed)
        if ($minute !== 0 && $minute !== 30) {
            return [
                'can_book' => false,
                'reason' => 'Резервациите трябва да са на 30-минутни интервали',
            ];
        }

        // Check if blocked
        if ($this->isSlotBlocked($datetime)) {
            return [
                'can_book' => false,
                'reason' => 'Този час е блокиран',
            ];
        }

        // Check if already booked
        if ($this->isSlotBooked($datetime, $excludeBookingId)) {
            return [
                'can_book' => false,
                'reason' => 'Този час вече е резервиран',
            ];
        }

        return [
            'can_book' => true,
            'reason' => null,
        ];
    }

    /**
     * Check if any slot in a time range has a conflict (booked or blocked)
     * Uses locking to prevent race conditions
     *
     * @param Carbon $startTime
     * @param Carbon $endTime
     * @param int|null $excludeBookingId
     * @param bool $useLock Whether to use pessimistic locking
     * @return array ['has_conflict' => bool, 'reason' => string|null]
     */
    public function checkRangeConflicts(Carbon $startTime, Carbon $endTime, ?int $excludeBookingId = null, bool $useLock = false): array
    {
        // Check all 30-minute slots in the range
        $currentTime = $startTime->copy();

        while ($currentTime < $endTime) {
            $slotEnd = $currentTime->copy()->addMinutes(30);

            // Build the query for overlapping bookings
            $query = Booking::where(function ($q) use ($currentTime, $slotEnd) {
                $q->where(function ($q2) use ($currentTime, $slotEnd) {
                    // Bookings with end_time: overlap if start < slot_end AND end > slot_start
                    $q2->whereNotNull('end_time')
                       ->where('start_time', '<', $slotEnd)
                       ->where('end_time', '>', $currentTime);
                })->orWhere(function ($q2) use ($currentTime) {
                    // Legacy bookings without end_time: exact start_time match
                    $q2->whereNull('end_time')
                       ->where('start_time', $currentTime);
                });
            });

            if ($excludeBookingId) {
                $query->where('id', '!=', $excludeBookingId);
            }

            // Apply pessimistic lock if requested (for use within transactions)
            if ($useLock) {
                $query->lockForUpdate();
            }

            if ($query->exists()) {
                return [
                    'has_conflict' => true,
                    'reason' => 'Този час вече е резервиран',
                ];
            }

            // Check if slot is blocked
            $timeOnly = $currentTime->format('H:i');
            $isBlocked = BlockedSlot::whereDate('date', $currentTime)
                ->where('start_time', '<=', $timeOnly)
                ->where('end_time', '>', $timeOnly)
                ->exists();

            if ($isBlocked) {
                return [
                    'has_conflict' => true,
                    'reason' => 'Един или повече часове в този период са блокирани',
                ];
            }

            $currentTime->addMinutes(30);
        }

        return [
            'has_conflict' => false,
            'reason' => null,
        ];
    }

    /**
     * Create a booking with transaction and locking to prevent race conditions
     *
     * @param Carbon $startTime
     * @param Carbon $endTime
     * @param string $userName
     * @param array|null $inviteeEmails
     * @return Booking
     * @throws BookingConflictException
     */
    public function createBookingWithLock(Carbon $startTime, Carbon $endTime, string $userName, ?array $inviteeEmails = null): Booking
    {
        return DB::transaction(function () use ($startTime, $endTime, $userName, $inviteeEmails) {
            // Re-check for conflicts with pessimistic locking
            // This ensures no other transaction can create a conflicting booking
            $conflicts = $this->checkRangeConflicts($startTime, $endTime, null, true);

            if ($conflicts['has_conflict']) {
                throw new BookingConflictException($conflicts['reason']);
            }

            // Create the booking
            $bookingData = [
                'start_time' => $startTime,
                'end_time' => $endTime,
                'user_name' => $userName,
            ];

            if (!empty($inviteeEmails)) {
                $bookingData['invitee_emails'] = $inviteeEmails;
            }

            return Booking::create($bookingData);
        });
    }

    /**
     * Update a booking with transaction and locking to prevent race conditions
     *
     * @param Booking $booking
     * @param Carbon|null $startTime
     * @param Carbon|null $endTime
     * @param string|null $userName
     * @return Booking
     * @throws BookingConflictException
     */
    public function updateBookingWithLock(Booking $booking, ?Carbon $startTime, ?Carbon $endTime, ?string $userName): Booking
    {
        return DB::transaction(function () use ($booking, $startTime, $endTime, $userName) {
            // Lock the booking row
            $booking = Booking::lockForUpdate()->find($booking->id);

            if (!$booking) {
                throw new BookingConflictException('Резервацията не е намерена');
            }

            $newStartTime = $startTime ?? $booking->start_time;
            $newEndTime = $endTime ?? $booking->end_time;

            // Only check conflicts if time is being changed
            if ($startTime || $endTime) {
                $conflicts = $this->checkRangeConflicts($newStartTime, $newEndTime, $booking->id, true);

                if ($conflicts['has_conflict']) {
                    throw new BookingConflictException($conflicts['reason']);
                }
            }

            // Update the booking
            if ($startTime) {
                $booking->start_time = $startTime;
            }
            if ($endTime) {
                $booking->end_time = $endTime;
            }
            if ($userName) {
                $booking->user_name = $userName;
            }

            $booking->save();

            return $booking;
        });
    }
}
