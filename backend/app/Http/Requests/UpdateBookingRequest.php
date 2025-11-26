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
                    'Резервацията трябва да бъде в работно време (8:30 - 18:00)'
                );
                return;
            }

            // Check if new slot is already booked (excluding current booking)
            // Uses half-open intervals [start, end) - adjacent bookings are allowed
            $bookingId = $this->route('id');
            $slotEnd = $startTime->copy()->addMinutes(30);

            $existingBooking = Booking::where(function ($q) use ($startTime, $slotEnd) {
                $q->where(function ($q2) use ($startTime, $slotEnd) {
                    // Bookings with end_time: overlap if start < slot_end AND end > slot_start
                    $q2->whereNotNull('end_time')
                       ->where('start_time', '<', $slotEnd)
                       ->where('end_time', '>', $startTime);
                })->orWhere(function ($q2) use ($startTime) {
                    // Legacy bookings without end_time: exact start_time match
                    $q2->whereNull('end_time')
                       ->where('start_time', $startTime);
                });
            })->where('id', '!=', $bookingId)->first();

            if ($existingBooking) {
                $validator->errors()->add(
                    'start_time',
                    'Този час вече е резервиран'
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
            'start_time.date_format' => 'Началният час трябва да бъде във формат: ГГГГ-ММ-ДД ЧЧ:ММ:СС',
            'user_name.max' => 'Името не може да надвишава 255 символа',
        ];
    }
}
