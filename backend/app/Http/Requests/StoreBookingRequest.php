<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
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
            'user_name' => [
                'required',
                'string',
                'min:2',
                'max:255',
                'regex:/^[\p{L}\s\-]+$/u'  // Letters, spaces, hyphens only (Unicode support)
            ],
            'invitee_emails' => 'nullable|array|max:10',
            'invitee_emails.*' => 'email:rfc,dns',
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

            try {
                $startTime = Carbon::parse($this->start_time);
                $endTime = Carbon::parse($this->end_time);
            } catch (\Exception $e) {
                $validator->errors()->add(
                    'start_time',
                    'Невалиден формат на датата'
                );
                return;
            }
            $now = Carbon::now();

            // Check if booking date is in the past
            if ($startTime->copy()->startOfDay()->lt(Carbon::today())) {
                $validator->errors()->add(
                    'start_time',
                    'Датата на резервацията не може да бъде в миналото'
                );
                return;
            }

            // Check if booking time is in the past (for today)
            if ($startTime->lt($now)) {
                $validator->errors()->add(
                    'start_time',
                    'Не може да резервирате минали часове'
                );
                return;
            }

            // Check if booking is on a weekend
            if ($startTime->isWeekend()) {
                $validator->errors()->add(
                    'start_time',
                    'Резервациите не са налични през уикендите'
                );
                return;
            }

            // Check if start time is within working hours (8:30-18:00)
            if ($startTime->hour < 8 ||
                ($startTime->hour == 8 && $startTime->minute < 30) ||
                $startTime->hour > 18 ||
                ($startTime->hour == 18 && $startTime->minute > 0)) {
                $validator->errors()->add(
                    'start_time',
                    'Резервацията трябва да започне в работно време (8:30 - 18:00)'
                );
                return;
            }

            // Check if end time is within working hours (18:00)
            $maxEndTime = $startTime->copy()->setHour(18)->setMinute(0)->setSecond(0);
            if ($endTime > $maxEndTime) {
                $validator->errors()->add(
                    'end_time',
                    'Резервацията трябва да завърши в работно време (до 18:00)'
                );
                return;
            }

            // Check if minutes are valid (0 or 30)
            if ($startTime->minute !== 0 && $startTime->minute !== 30) {
                $validator->errors()->add(
                    'start_time',
                    'Резервациите трябва да започват на 30-минутни интервали'
                );
                return;
            }

            // Note: Conflict checking (booked/blocked slots) is done in the service layer
            // within a database transaction to prevent race conditions
        });
    }

    /**
     * Custom error messages
     */
    public function messages(): array
    {
        return [
            'start_time.required' => 'Началният час е задължителен',
            'start_time.date_format' => 'Началният час трябва да бъде във формат: ГГГГ-ММ-ДД ЧЧ:ММ:СС',
            'end_time.required' => 'Крайният час е задължителен',
            'end_time.date_format' => 'Крайният час трябва да бъде във формат: ГГГГ-ММ-ДД ЧЧ:ММ:СС',
            'end_time.after' => 'Крайният час трябва да бъде след началния час',
            'user_name.required' => 'Името е задължително',
            'user_name.min' => 'Името трябва да бъде поне 2 символа',
            'user_name.max' => 'Името не може да надвишава 255 символа',
            'user_name.regex' => 'Името може да съдържа само букви, интервали и тирета',
            'invitee_emails.array' => 'Имейлите трябва да бъдат подадени като списък',
            'invitee_emails.max' => 'Максимум 10 имейла за покана',
            'invitee_emails.*.email' => 'Невалиден имейл адрес',
        ];
    }
}
