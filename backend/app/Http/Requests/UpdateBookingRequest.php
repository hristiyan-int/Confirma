<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use App\Models\Booking;
use Carbon\Carbon;

class UpdateBookingRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        // Admin only - protected by auth:sanctum middleware
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'start_time' => 'sometimes|date_format:Y-m-d H:i:s',
            'end_time' => 'sometimes|date_format:Y-m-d H:i:s',
            'user_name' => 'sometimes|string|max:255',
        ];
    }

    /**
     * Configure the validator instance.
     */
    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            if ($validator->failed() || !$this->has('start_time')) {
                return;
            }

            $startTime = Carbon::parse($this->start_time);

            // Check if within working hours (8:30-18:00)
            if ($startTime->hour < 8 ||
                ($startTime->hour == 8 && $startTime->minute < 30) ||
                $startTime->hour > 18 ||
                ($startTime->hour == 18 && $startTime->minute > 0)) {
                $validator->errors()->add(
                    'start_time',
                    'Booking must be within working hours (8:30 AM - 6:00 PM)'
                );
                return;
            }

            // Check if new slot is already booked (excluding current booking)
            $bookingId = $this->route('id');
            $existingBooking = Booking::where('start_time', $startTime)
                ->where('id', '!=', $bookingId)
                ->first();

            if ($existingBooking) {
                $validator->errors()->add(
                    'start_time',
                    'This time slot is already booked'
                );
            }
        });
    }

    /**
     * Custom error messages
     */
    public function messages(): array
    {
        return [
            'start_time.date_format' => 'Start time must be in format: YYYY-MM-DD HH:MM:SS',
            'user_name.max' => 'User name cannot exceed 255 characters',
        ];
    }
}
