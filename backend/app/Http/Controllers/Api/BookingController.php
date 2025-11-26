<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Booking;
use App\Http\Requests\StoreBookingRequest;
use App\Http\Requests\UpdateBookingRequest;
use App\Http\Resources\BookingResource;
use App\Services\AvailabilityService;
use App\Events\BookingCreated;
use App\Events\BookingUpdated;
use App\Events\BookingDeleted;
use App\Http\Controllers\Api\SseController;
use App\Models\AuditLog;
use App\Exceptions\BookingConflictException;
use App\Mail\EmailService;
use Carbon\Carbon;
use Laravel\Sanctum\PersonalAccessToken;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Log;

class BookingController extends Controller
{
    protected $availabilityService;
    protected $emailService;

    public function __construct(AvailabilityService $availabilityService, EmailService $emailService)
    {
        $this->availabilityService = $availabilityService;
        $this->emailService = $emailService;
    }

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
     * Return unauthorized response
     *
     * @param string $message
     * @return \Illuminate\Http\JsonResponse
     */
    protected function unauthorizedResponse(string $message)
    {
        return response()->json([
            'success' => false,
            'message' => $message,
        ], 401);
    }

    /**
     * Get availability for a specific date
     * Returns 20 half-hour slots (8:30AM-6PM) with their status
     *
     * @param string $date
     * @return \Illuminate\Http\JsonResponse
     */
    public function getAvailability(Request $request, $date)
    {
        // Validate API authentication (webhook token or Sanctum API key)
        $auth = $this->validateApiAuth($request);
        if (!$auth['valid']) {
            return $this->unauthorizedResponse($auth['error']);
        }

        try {
            $dateObj = Carbon::parse($date)->startOfDay();
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Невалиден формат на датата',
            ], 400);
        }

        $slots = $this->availabilityService->checkAvailability($dateObj);

        return response()->json([
            'success' => true,
            'date' => $dateObj->format('Y-m-d'),
            'slots' => $slots,
        ]);
    }

    /**
     * Get availability for a specific date (POST version with date in body)
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function getAvailabilityPost(Request $request)
    {
        // Validate API authentication (webhook token or Sanctum API key)
        $auth = $this->validateApiAuth($request);
        if (!$auth['valid']) {
            return $this->unauthorizedResponse($auth['error']);
        }

        // Validate date parameter
        $validated = $request->validate([
            'date' => 'required|date_format:Y-m-d',
        ]);

        try {
            $dateObj = Carbon::parse($validated['date'])->startOfDay();
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Невалиден формат на датата',
            ], 400);
        }

        $slots = $this->availabilityService->checkAvailability($dateObj);

        return response()->json([
            'success' => true,
            'date' => $dateObj->format('Y-m-d'),
            'slots' => $slots,
        ]);
    }

    /**
     * Create a new booking
     *
     * @param StoreBookingRequest $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function store(StoreBookingRequest $request)
    {
        try {
            // Validate API authentication (webhook token or Sanctum API key)
            $auth = $this->validateApiAuth($request);
            if (!$auth['valid']) {
                return $this->unauthorizedResponse($auth['error']);
            }

            // Validation is handled by StoreBookingRequest
            $startTime = Carbon::parse($request->start_time);
            $endTime = Carbon::parse($request->end_time);
            $inviteeEmails = $request->input('invitee_emails', []);

            try {
                // Create booking with transaction and locking to prevent race conditions
                // Pass invitee_emails to store them in the database for cancellation notifications
                $booking = $this->availabilityService->createBookingWithLock(
                    $startTime,
                    $endTime,
                    $request->user_name,
                    !empty($inviteeEmails) ? $inviteeEmails : null
                );
            } catch (BookingConflictException $e) {
                return response()->json([
                    'success' => false,
                    'message' => $e->getMessage(),
                ], 409); // 409 Conflict
            }

            // Broadcast the event to all connected clients
            $this->broadcastBookingCreated($booking);

            // Send invitation emails if provided
            $emailResults = null;
            if (!empty($inviteeEmails)) {
                $emailResults = $this->emailService->processBookingInvitations($booking, $inviteeEmails);
            }

            // Log the create action (public booking)
            AuditLog::log(
                'create',
                'Booking',
                $booking->id,
                null,
                $booking->user_name,
                "Създадена резервация: {$startTime->format('Y-m-d H:i')} - {$endTime->format('H:i')}" .
                    (!empty($inviteeEmails) ? " (покани: " . count($inviteeEmails) . ")" : ""),
                $request->ip()
            );

            $response = [
                'success' => true,
                'booking' => new BookingResource($booking),
                'message' => 'Резервацията е създадена успешно',
            ];

            if ($emailResults) {
                $response['invitations'] = [
                    'sent' => $emailResults['sent'],
                    'failed' => $emailResults['failed'],
                ];
            }

            return response()->json($response, 201);
        } catch (ValidationException $e) {
            // Re-throw validation exceptions so Laravel handles them properly
            throw $e;
        } catch (\Exception $e) {
            Log::error('Booking creation failed', [
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Грешка при създаване на резервация',
                'debug' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Create a new booking (admin only - uses Sanctum auth)
     *
     * @param StoreBookingRequest $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function adminStore(StoreBookingRequest $request)
    {
        // Validation is handled by StoreBookingRequest
        $startTime = Carbon::parse($request->start_time);
        $endTime = Carbon::parse($request->end_time);

        try {
            // Create booking with transaction and locking to prevent race conditions
            $booking = $this->availabilityService->createBookingWithLock(
                $startTime,
                $endTime,
                $request->user_name
            );
        } catch (BookingConflictException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 409); // 409 Conflict
        }

        // Broadcast the event to all connected clients
        $this->broadcastBookingCreated($booking);

        // Log the create action (admin booking)
        AuditLog::log(
            'create',
            'Booking',
            $booking->id,
            $request->user()->id,
            $request->user()->username,
            "Създадена резервация за: {$booking->user_name} ({$startTime->format('Y-m-d H:i')} - {$endTime->format('H:i')})",
            $request->ip()
        );

        return response()->json([
            'success' => true,
            'booking' => new BookingResource($booking),
            'message' => 'Резервацията е създадена успешно',
        ], 201);
    }

    /**
     * Get a single booking
     *
     * @param Request $request
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function show(Request $request, $id)
    {
        // Validate API authentication (webhook token or Sanctum API key)
        $auth = $this->validateApiAuth($request);
        if (!$auth['valid']) {
            return $this->unauthorizedResponse($auth['error']);
        }

        $booking = Booking::find($id);

        if (!$booking) {
            return response()->json([
                'success' => false,
                'message' => 'Резервацията не е намерена',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'booking' => new BookingResource($booking),
        ]);
    }

    /**
     * Cancel a booking (public endpoint)
     *
     * @param Request $request
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function cancel(Request $request, $id)
    {
        try {
            // Validate API authentication (webhook token or Sanctum API key)
            $auth = $this->validateApiAuth($request);
            if (!$auth['valid']) {
                return $this->unauthorizedResponse($auth['error']);
            }

            $booking = Booking::find($id);

            if (!$booking) {
                return response()->json([
                    'success' => false,
                    'message' => 'Резервацията не е намерена',
                ], 404);
            }

            // Store booking data before deletion
            $bookingId = $booking->id;
            $startTime = $booking->start_time->format('Y-m-d H:i:s');
            $userName = $booking->user_name;

            // Send cancellation emails to invitees before deleting
            $cancellationResults = $this->emailService->processBookingCancellation($booking);

            $booking->delete();

            // Broadcast the event to all connected clients
            broadcast(new BookingDeleted($bookingId, $startTime, $userName))->toOthers();

            // Also broadcast via SSE
            SseController::broadcastEvent('booking.deleted', [
                'id' => $bookingId,
                'start_time' => $startTime,
                'user_name' => $userName,
            ]);

            // Log the cancel action (public cancellation)
            $logMessage = "Отменена резервация: {$startTime}";
            if ($cancellationResults['sent'] > 0) {
                $logMessage .= " (изпратени {$cancellationResults['sent']} уведомления)";
            }
            AuditLog::log(
                'delete',
                'Booking',
                $bookingId,
                null,
                $userName,
                $logMessage,
                $request->ip()
            );

            return response()->json([
                'success' => true,
                'message' => 'Резервацията е отменена успешно',
                'cancellation_emails' => [
                    'sent' => $cancellationResults['sent'],
                    'failed' => $cancellationResults['failed'],
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('Booking cancellation failed', [
                'booking_id' => $id,
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Грешка при анулиране на резервацията',
                'debug' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get all bookings (admin only)
     *
     * @return \Illuminate\Http\JsonResponse
     */
    public function index()
    {
        $bookings = Booking::orderBy('start_time', 'desc')->get();

        return response()->json([
            'success' => true,
            'data' => BookingResource::collection($bookings),
        ]);
    }

    /**
     * Update a booking (admin only)
     *
     * @param UpdateBookingRequest $request
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function update(UpdateBookingRequest $request, $id)
    {
        $booking = Booking::find($id);

        if (!$booking) {
            return response()->json([
                'success' => false,
                'message' => 'Резервацията не е намерена',
            ], 404);
        }

        try {
            // Update booking with transaction and locking to prevent race conditions
            $booking = $this->availabilityService->updateBookingWithLock(
                $booking,
                $request->has('start_time') ? Carbon::parse($request->start_time) : null,
                $request->has('end_time') ? Carbon::parse($request->end_time) : null,
                $request->has('user_name') ? $request->user_name : null
            );
        } catch (BookingConflictException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 409); // 409 Conflict
        }

        // Broadcast the event to all connected clients
        $this->broadcastBookingUpdated($booking);

        // Log the update action
        AuditLog::log(
            'update',
            'Booking',
            $booking->id,
            $request->user()->id,
            $request->user()->username,
            "Обновена резервация за: {$booking->user_name}",
            $request->ip()
        );

        return response()->json([
            'success' => true,
            'booking' => new BookingResource($booking),
        ]);
    }

    /**
     * Delete a booking (admin only)
     *
     * @param Request $request
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function destroy(Request $request, $id)
    {
        $booking = Booking::find($id);

        if (!$booking) {
            return response()->json([
                'success' => false,
                'message' => 'Резервацията не е намерена',
            ], 404);
        }

        // Store booking data before deletion
        $bookingId = $booking->id;
        $startTime = $booking->start_time->format('Y-m-d H:i:s');
        $userName = $booking->user_name;

        // Send cancellation emails to invitees before deleting
        $cancellationResults = $this->emailService->processBookingCancellation($booking);

        $booking->delete();

        // Broadcast the event to all connected clients
        broadcast(new BookingDeleted($bookingId, $startTime, $userName))->toOthers();

        // Also broadcast via SSE
        SseController::broadcastEvent('booking.deleted', [
            'id' => $bookingId,
            'start_time' => $startTime,
            'user_name' => $userName,
        ]);

        // Log the delete action
        $logMessage = "Изтрита резервация за: {$userName}";
        if ($cancellationResults['sent'] > 0) {
            $logMessage .= " (изпратени {$cancellationResults['sent']} уведомления)";
        }
        AuditLog::log(
            'delete',
            'Booking',
            $bookingId,
            $request->user()->id,
            $request->user()->username,
            $logMessage,
            $request->ip()
        );

        return response()->json([
            'success' => true,
            'message' => 'Резервацията е изтрита успешно',
            'cancellation_emails' => [
                'sent' => $cancellationResults['sent'],
                'failed' => $cancellationResults['failed'],
            ],
        ]);
    }

    /**
     * Get booking history with pagination (admin only)
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function history(Request $request)
    {
        $perPage = $request->input('per_page', 15);
        $bookings = Booking::orderBy('created_at', 'desc')->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => BookingResource::collection($bookings->items()),
            'pagination' => [
                'current_page' => $bookings->currentPage(),
                'last_page' => $bookings->lastPage(),
                'per_page' => $bookings->perPage(),
                'total' => $bookings->total(),
            ],
        ]);
    }

    /**
     * Broadcast booking created event via WebSocket and SSE
     *
     * @param Booking $booking
     * @return void
     */
    protected function broadcastBookingCreated(Booking $booking): void
    {
        broadcast(new BookingCreated($booking))->toOthers();

        SseController::broadcastEvent('booking.created', [
            'id' => $booking->id,
            'user_name' => $booking->user_name,
            'start_time' => $booking->start_time->format('Y-m-d H:i:s'),
            'end_time' => $booking->end_time ? $booking->end_time->format('Y-m-d H:i:s') : null,
        ]);
    }

    /**
     * Broadcast booking updated event via WebSocket and SSE
     *
     * @param Booking $booking
     * @return void
     */
    protected function broadcastBookingUpdated(Booking $booking): void
    {
        broadcast(new BookingUpdated($booking))->toOthers();

        SseController::broadcastEvent('booking.updated', [
            'id' => $booking->id,
            'user_name' => $booking->user_name,
            'start_time' => $booking->start_time->format('Y-m-d H:i:s'),
            'end_time' => $booking->end_time ? $booking->end_time->format('Y-m-d H:i:s') : null,
        ]);
    }
}
