<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Booking;
use App\Models\BlockedSlot;
use Carbon\Carbon;
use Illuminate\Validation\ValidationException;

class WebhookController extends Controller
{
    /**
     * Handle booking from external webhook (n8n)
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function handleBooking(Request $request)
    {
        // Validate webhook token for security
        $token = $request->header('X-Webhook-Token');
        $expectedToken = config('services.n8n.webhook_token', env('N8N_WEBHOOK_TOKEN'));

        if (!$token || $token !== $expectedToken) {
            return response()->json([
                'success' => false,
                'message' => 'Неоторизиран: Невалиден webhook токен',
                'data' => null,
            ], 401);
        }

        // Validate incoming data
        $validated = $request->validate([
            'start_time' => 'required|date',
            'end_time' => 'required|date|after:start_time',
            'user_name' => 'required|string|max:255',
            'source' => 'nullable|string', // e.g., 'n8n', 'slack', 'api'
        ]);

        try {
            $startTime = Carbon::parse($validated['start_time']);

            // Check if within working hours (8:30-18)
            if ($startTime->hour < 8 || ($startTime->hour == 8 && $startTime->minute < 30) || $startTime->hour >= 18) {
                return response()->json([
                    'success' => false,
                    'message' => 'Резервацията трябва да бъде в работно време (8:30 - 18:00)',
                    'data' => [
                        'working_hours' => [
                            'start' => '08:30',
                            'end' => '18:00',
                        ],
                        'requested_time' => $startTime->format('H:i'),
                    ],
                ], 422);
            }

            // Check if slot is already booked
            $existingBooking = Booking::where('start_time', $startTime)->first();
            if ($existingBooking) {
                return response()->json([
                    'success' => false,
                    'message' => 'Този часови слот вече е резервиран',
                    'data' => [
                        'existing_booking' => [
                            'id' => $existingBooking->id,
                            'user_name' => $existingBooking->user_name,
                            'start_time' => $existingBooking->start_time->format('Y-m-d H:i:s'),
                            'end_time' => $existingBooking->end_time ? $existingBooking->end_time->format('Y-m-d H:i:s') : null,
                        ],
                    ],
                ], 422);
            }

            // Check if slot is blocked
            $timeOnly = $startTime->format('H:i');
            $blockedSlot = BlockedSlot::whereDate('date', $startTime)
                ->where('start_time', '<=', $timeOnly)
                ->where('end_time', '>', $timeOnly)
                ->first();

            if ($blockedSlot) {
                return response()->json([
                    'success' => false,
                    'message' => 'Този часови слот е блокиран',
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
                'end_time' => Carbon::parse($validated['end_time']),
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
