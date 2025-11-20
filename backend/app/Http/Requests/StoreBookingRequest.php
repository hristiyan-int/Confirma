<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use App\Models\Booking;
use App\Models\BlockedSlot;
use Carbon\Carbon;

class StoreBookingRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true; // Public endpoint
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'start_time' => 'required|date_format:Y-m-d H:i:s',
            'end_time' => 'required|date_format:Y-m-d H:i:s|after:start_time',
            'user_name' => 'required|string|max:255',
        ];
    }

    /**
     * Configure the validator instance.
     */
    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            if ($validator->failed()) {
                return;
            }

            $startTime = Carbon::parse($this->start_time);
            $endTime = Carbon::parse($this->end_time);

            // Check if start time is within working hours (8:30-18:00)
            if ($startTime->hour < 8 ||
                ($startTime->hour == 8 && $startTime->minute < 30) ||
                $startTime->hour > 18 ||
                ($startTime->hour == 18 && $startTime->minute > 0)) {
                $validator->errors()->add(
                    'start_time',
                    'Booking must start within working hours (8:30 AM - 6:00 PM)'
                );
                return;
            }

            // Check if end time is within working hours (18:00)
            $maxEndTime = $startTime->copy()->setHour(18)->setMinute(0)->setSecond(0);
            if ($endTime > $maxEndTime) {
                $validator->errors()->add(
                    'end_time',
                    'Booking must end within working hours (6:00 PM)'
                );
                return;
            }

            // Check if minutes are valid (0 or 30)
            if ($startTime->minute !== 0 && $startTime->minute !== 30) {
                $validator->errors()->add(
                    'start_time',
                    'Bookings must start on 30-minute intervals'
                );
                return;
            }

            // Check all 30-minute slots within the duration
            $currentTime = $startTime->copy();
            while ($currentTime < $endTime) {
                // Check if slot is already booked
                $existingBooking = Booking::where('start_time', $currentTime)->first();
                if ($existingBooking) {
                    $validator->errors()->add(
                        'start_time',
                        'This time slot is already booked'
                    );
                    return;
                }

                // Check if slot is blocked
                $timeOnly = $currentTime->format('H:i');
                $isBlocked = BlockedSlot::whereDate('date', $currentTime)
                    ->where('start_time', '<=', $timeOnly)
                    ->where('end_time', '>', $timeOnly)
                    ->exists();

                if ($isBlocked) {
                    $validator->errors()->add(
                        'start_time',
                        'One or more time slots in this duration are blocked'
                    );
                    return;
                }

                // Move to next 30-minute slot
                $currentTime->addMinutes(30);
            }
        });
    }

    /**
     * Custom error messages
     */
    public function messages(): array
    {
        return [
            'start_time.required' => 'Start time is required',
            'start_time.date_format' => 'Start time must be in format: YYYY-MM-DD HH:MM:SS',
            'end_time.required' => 'End time is required',
            'end_time.date_format' => 'End time must be in format: YYYY-MM-DD HH:MM:SS',
            'end_time.after' => 'End time must be after start time',
            'user_name.required' => 'User name is required',
            'user_name.max' => 'User name cannot exceed 255 characters',
        ];
    }
}
