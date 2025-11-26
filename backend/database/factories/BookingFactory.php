<?php

namespace Database\Factories;

use App\Models\Booking;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Booking>
 */
class BookingFactory extends Factory
{
    protected $model = Booking::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        // Generate a random weekday in the future
        $startDate = Carbon::now()->addDays(rand(1, 30));
        while ($startDate->isWeekend()) {
            $startDate->addDay();
        }

        // Random hour between 8:30 and 17:30 (on 30-minute intervals)
        $hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
        $minutes = [0, 30];
        $hour = fake()->randomElement($hours);
        $minute = $hour === 8 ? 30 : fake()->randomElement($minutes);

        $startTime = $startDate->copy()->setHour($hour)->setMinute($minute)->setSecond(0);
        $endTime = $startTime->copy()->addMinutes(30);

        return [
            'start_time' => $startTime,
            'end_time' => $endTime,
            'user_name' => fake()->name(),
        ];
    }

    /**
     * Set specific start and end times
     */
    public function withTimes(Carbon $startTime, Carbon $endTime): static
    {
        return $this->state(fn (array $attributes) => [
            'start_time' => $startTime,
            'end_time' => $endTime,
        ]);
    }

    /**
     * Set a specific duration in minutes
     */
    public function withDuration(int $minutes): static
    {
        return $this->state(function (array $attributes) use ($minutes) {
            $startTime = $attributes['start_time'];
            return [
                'end_time' => $startTime->copy()->addMinutes($minutes),
            ];
        });
    }

    /**
     * Create a booking for tomorrow at a specific time
     */
    public function tomorrow(int $hour = 10, int $minute = 0): static
    {
        $tomorrow = Carbon::tomorrow();
        while ($tomorrow->isWeekend()) {
            $tomorrow->addDay();
        }

        $startTime = $tomorrow->copy()->setHour($hour)->setMinute($minute)->setSecond(0);
        $endTime = $startTime->copy()->addMinutes(30);

        return $this->state(fn (array $attributes) => [
            'start_time' => $startTime,
            'end_time' => $endTime,
        ]);
    }

    /**
     * Create a booking for a specific date
     */
    public function onDate(Carbon $date, int $hour = 10, int $minute = 0): static
    {
        $startTime = $date->copy()->setHour($hour)->setMinute($minute)->setSecond(0);
        $endTime = $startTime->copy()->addMinutes(30);

        return $this->state(fn (array $attributes) => [
            'start_time' => $startTime,
            'end_time' => $endTime,
        ]);
    }
}
