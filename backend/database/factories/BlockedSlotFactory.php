<?php

namespace Database\Factories;

use App\Models\BlockedSlot;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\BlockedSlot>
 */
class BlockedSlotFactory extends Factory
{
    protected $model = BlockedSlot::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        // Generate a random weekday in the future
        $date = Carbon::now()->addDays(rand(1, 30));
        while ($date->isWeekend()) {
            $date->addDay();
        }

        return [
            'date' => $date->format('Y-m-d'),
            'start_time' => '10:00',
            'end_time' => '11:00',
            'reason' => fake()->optional()->sentence(),
        ];
    }

    /**
     * Set a specific date
     */
    public function onDate(Carbon $date): static
    {
        return $this->state(fn (array $attributes) => [
            'date' => $date->format('Y-m-d'),
        ]);
    }

    /**
     * Set specific time range
     */
    public function withTimeRange(string $startTime, string $endTime): static
    {
        return $this->state(fn (array $attributes) => [
            'start_time' => $startTime,
            'end_time' => $endTime,
        ]);
    }

    /**
     * Create a blocked slot for tomorrow
     */
    public function tomorrow(): static
    {
        $tomorrow = Carbon::tomorrow();
        while ($tomorrow->isWeekend()) {
            $tomorrow->addDay();
        }

        return $this->state(fn (array $attributes) => [
            'date' => $tomorrow->format('Y-m-d'),
        ]);
    }

    /**
     * Set a specific reason
     */
    public function withReason(string $reason): static
    {
        return $this->state(fn (array $attributes) => [
            'reason' => $reason,
        ]);
    }
}
