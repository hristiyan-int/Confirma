<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Booking;
use App\Models\BlockedSlot;
use Carbon\Carbon;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

class WebhookController extends Controller
{
    /**
     * Validate API authentication using either:
     * 1. X-Webhook-Token header (N8N_WEBHOOK_TOKEN from .env)
     * 2. Authorization: Bearer {token} header (Sanctum API key)
     *
     * @param Request $request
     * @return array ['valid' => bool, 'error' => string|null]
     */
    protected function validateApiAuth(Request $request): array
    {
        // Check for X-Webhook-Token header first
        $webhookToken = $request->header('X-Webhook-Token');
        $expectedWebhookToken = config('services.n8n.webhook_token');

        if ($webhookToken && $webhookToken === $expectedWebhookToken) {
            return ['valid' => true, 'error' => null];
        }

        // Check for Bearer token (Sanctum API key)
        $bearerToken = $request->bearerToken();

        if ($bearerToken) {
            $accessToken = PersonalAccessToken::findToken($bearerToken);

            if ($accessToken) {
                // Update last_used_at timestamp
                $accessToken->forceFill(['last_used_at' => now()])->save();
                return ['valid' => true, 'error' => null];
            }
        }

        // No valid authentication found
        return [
            'valid' => false,
            'error' => 'Неоторизиран: Невалиден API токен. Моля, използвайте X-Webhook-Token хедър или Authorization: Bearer {api_ключ}'
        ];
    }

    /**
     * Handle booking from external webhook (n8n)
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function handleBooking(Request $request)
    {
        // Validate API authentication (webhook token or Sanctum API key)
        $auth = $this->validateApiAuth($request);

        if (!$auth['valid']) {
            return response()->json([
                'success' => false,
                'message' => $auth['error'],
                'data' => null,
            ], 401);
        }

        // Validate incoming data
        $validated = $request->validate([
            'start_time' => 'required|date',
            'end_time' => 'required|date|after:start_time',
            'user_name' => [
                'required',
                'string',
                'min:2',
                'max:255',
                'regex:/^[\p{L}\s\-]+$/u'  // Letters, spaces, hyphens only (Unicode support)
            ],
            'source' => 'nullable|string', // e.g., 'n8n', 'slack', 'api'
        ], [
            'user_name.min' => 'Името трябва да бъде поне 2 символа',
            'user_name.regex' => 'Името може да съдържа само букви, интервали и тирета',
        ]);

        try {
            $startTime = Carbon::parse($validated['start_time']);
            $endTime = Carbon::parse($validated['end_time']);
            $now = Carbon::now();

            // Check if booking date is in the past
            if ($startTime->copy()->startOfDay()->lt(Carbon::today())) {
                return response()->json([
                    'success' => false,
                    'message' => 'Датата на резервацията не може да бъде в миналото',
                    'data' => [
                        'requested_date' => $startTime->format('Y-m-d'),
                        'today' => Carbon::today()->format('Y-m-d'),
                    ],
                ], 422);
            }

            // Check if booking time is in the past (for today)
            if ($startTime->lt($now)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Не може да резервирате минали часове',
                    'data' => [
                        'requested_time' => $startTime->format('Y-m-d H:i:s'),
                        'current_time' => $now->format('Y-m-d H:i:s'),
                    ],
                ], 422);
            }

            // Check if booking is on a weekend
            if ($startTime->isWeekend()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Резервациите не са налични през уикендите',
                    'data' => [
                        'requested_date' => $startTime->format('Y-m-d'),
                        'day_of_week' => $startTime->dayName,
                    ],
                ], 422);
            }

            // Check if end time is on a different day or weekend
            if (!$startTime->isSameDay($endTime)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Резервацията не може да продължава в друг ден',
                    'data' => [
                        'start_date' => $startTime->format('Y-m-d'),
                        'end_date' => $endTime->format('Y-m-d'),
                    ],
                ], 422);
            }

            // Check if start time is within working hours (8:30-18:00)
            if ($startTime->hour < 8 || ($startTime->hour == 8 && $startTime->minute < 30) || $startTime->hour >= 18) {
                return response()->json([
                    'success' => false,
                    'message' => 'Резервацията трябва да започне в работно време (8:30 - 18:00)',
                    'data' => [
                        'working_hours' => [
                            'start' => '08:30',
                            'end' => '18:00',
                        ],
                        'requested_start_time' => $startTime->format('H:i'),
                    ],
                ], 422);
            }

            // Check if end time is within working hours (must end by 18:00)
            if ($endTime->hour > 18 || ($endTime->hour == 18 && $endTime->minute > 0)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Резервацията трябва да завърши до 18:00 часа',
                    'data' => [
                        'working_hours' => [
                            'start' => '08:30',
                            'end' => '18:00',
                        ],
                        'requested_end_time' => $endTime->format('H:i'),
                    ],
                ], 422);
            }

            // Check for overlapping bookings
            $overlappingBooking = Booking::where(function ($query) use ($startTime, $endTime) {
                $query->where(function ($q) use ($startTime, $endTime) {
                    // New booking starts during an existing booking
                    $q->where('start_time', '<=', $startTime)
                      ->where('end_time', '>', $startTime);
                })->orWhere(function ($q) use ($startTime, $endTime) {
                    // New booking ends during an existing booking
                    $q->where('start_time', '<', $endTime)
                      ->where('end_time', '>=', $endTime);
                })->orWhere(function ($q) use ($startTime, $endTime) {
                    // New booking completely contains an existing booking
                    $q->where('start_time', '>=', $startTime)
                      ->where('end_time', '<=', $endTime);
                });
            })->first();

            if ($overlappingBooking) {
                return response()->json([
                    'success' => false,
                    'message' => 'Има припокриване с друга резервация в този период',
                    'data' => [
                        'overlapping_booking' => [
                            'id' => $overlappingBooking->id,
                            'user_name' => $overlappingBooking->user_name,
                            'start_time' => $overlappingBooking->start_time->format('Y-m-d H:i:s'),
                            'end_time' => $overlappingBooking->end_time ? $overlappingBooking->end_time->format('Y-m-d H:i:s') : null,
                        ],
                    ],
                ], 422);
            }

            // Check if any part of the booking period is blocked
            $startTimeOnly = $startTime->format('H:i');
            $endTimeOnly = $endTime->format('H:i');

            $blockedSlot = BlockedSlot::whereDate('date', $startTime)
                ->where(function ($query) use ($startTimeOnly, $endTimeOnly) {
                    $query->where(function ($q) use ($startTimeOnly, $endTimeOnly) {
                        // Blocked slot starts during the booking
                        $q->where('start_time', '>=', $startTimeOnly)
                          ->where('start_time', '<', $endTimeOnly);
                    })->orWhere(function ($q) use ($startTimeOnly, $endTimeOnly) {
                        // Blocked slot ends during the booking
                        $q->where('end_time', '>', $startTimeOnly)
                          ->where('end_time', '<=', $endTimeOnly);
                    })->orWhere(function ($q) use ($startTimeOnly, $endTimeOnly) {
                        // Blocked slot completely contains the booking
                        $q->where('start_time', '<=', $startTimeOnly)
                          ->where('end_time', '>=', $endTimeOnly);
                    });
                })
                ->first();

            if ($blockedSlot) {
                return response()->json([
                    'success' => false,
                    'message' => 'Част от периода е блокирана',
                    'data' => [
                        'blocked_slot' => [
                            'date' => $startTime->format('Y-m-d'),
                            'time_range' => $blockedSlot->start_time . ' - ' . $blockedSlot->end_time,
                            'reason' => $blockedSlot->reason ?? 'Няма посочена причина',
                        ],
                    ],
                ], 422);
            }

            // Create booking
            $booking = Booking::create([
                'start_time' => $startTime,
                'end_time' => $endTime,
                'user_name' => $validated['user_name'],
            ]);

            // TODO: Broadcast event for real-time updates (Phase 5)
            // broadcast(new BookingCreated($booking));

            return response()->json([
                'success' => true,
                'message' => 'Резервацията е създадена успешно',
                'data' => [
                    'booking' => [
                        'id' => $booking->id,
                        'start_time' => $booking->start_time->format('Y-m-d H:i:s'),
                        'end_time' => $booking->end_time->format('Y-m-d H:i:s'),
                        'user_name' => $booking->user_name,
                        'source' => $validated['source'] ?? 'webhook',
                        'created_at' => $booking->created_at->format('Y-m-d H:i:s'),
                    ],
                ],
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Грешка при обработка на резервацията: ' . $e->getMessage(),
                'data' => [
                    'error' => [
                        'type' => get_class($e),
                        'trace' => config('app.debug') ? $e->getTraceAsString() : null,
                    ],
                ],
            ], 500);
        }
    }
}
