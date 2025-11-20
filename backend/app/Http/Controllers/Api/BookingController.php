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
use Carbon\Carbon;

class BookingController extends Controller
{
    protected $availabilityService;

    public function __construct(AvailabilityService $availabilityService)
    {
        $this->availabilityService = $availabilityService;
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
        // Validate API token
        $token = $request->header('X-Webhook-Token');
        $expectedToken = config('services.n8n.webhook_token', env('N8N_WEBHOOK_TOKEN'));

        if (!$token || $token !== $expectedToken) {
            return response()->json([
                'success' => false,
                'message' => 'Неоторизиран: Невалиден API токен',
            ], 401);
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
        // Validate API token
        $token = $request->header('X-Webhook-Token');
        $expectedToken = config('services.n8n.webhook_token', env('N8N_WEBHOOK_TOKEN'));

        if (!$token || $token !== $expectedToken) {
            return response()->json([
                'success' => false,
                'message' => 'Неоторизиран: Невалиден API токен',
            ], 401);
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
        // Validation is handled by StoreBookingRequest
        $startTime = Carbon::parse($request->start_time);
        $endTime = Carbon::parse($request->end_time);

        // Create booking with start_time and end_time
        $booking = Booking::create([
            'start_time' => $startTime,
            'end_time' => $endTime,
            'user_name' => $request->user_name,
        ]);

        // Broadcast the event to all connected clients
        broadcast(new BookingCreated($booking))->toOthers();

        // Also broadcast via SSE
        SseController::broadcastEvent('booking.created', [
            'id' => $booking->id,
            'user_name' => $booking->user_name,
            'start_time' => $booking->start_time->format('Y-m-d H:i:s'),
            'end_time' => $booking->end_time ? $booking->end_time->format('Y-m-d H:i:s') : null,
        ]);

        return response()->json([
            'success' => true,
            'booking' => new BookingResource($booking),
            'message' => 'Booking created successfully',
        ], 201);
    }

    /**
     * Get a single booking
     *
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function show($id)
    {
        $booking = Booking::find($id);

        if (!$booking) {
            return response()->json([
                'success' => false,
                'message' => 'Booking not found',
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
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function cancel($id)
    {
        $booking = Booking::find($id);

        if (!$booking) {
            return response()->json([
                'success' => false,
                'message' => 'Booking not found',
            ], 404);
        }

        // Store booking data before deletion
        $bookingId = $booking->id;
        $startTime = $booking->start_time->format('Y-m-d H:i:s');
        $userName = $booking->user_name;

        $booking->delete();

        // Broadcast the event to all connected clients
        broadcast(new BookingDeleted($bookingId, $startTime, $userName))->toOthers();

        // Also broadcast via SSE
        SseController::broadcastEvent('booking.deleted', [
            'id' => $bookingId,
            'start_time' => $startTime,
            'user_name' => $userName,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Booking cancelled successfully',
        ]);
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
                'message' => 'Booking not found',
            ], 404);
        }

        // Validation is handled by UpdateBookingRequest
        if ($request->has('start_time')) {
            $booking->start_time = Carbon::parse($request->start_time);
        }

        if ($request->has('end_time')) {
            $booking->end_time = Carbon::parse($request->end_time);
        }

        if ($request->has('user_name')) {
            $booking->user_name = $request->user_name;
        }

        $booking->save();

        // Broadcast the event to all connected clients
        broadcast(new BookingUpdated($booking))->toOthers();

        // Also broadcast via SSE
        SseController::broadcastEvent('booking.updated', [
            'id' => $booking->id,
            'user_name' => $booking->user_name,
            'start_time' => $booking->start_time->format('Y-m-d H:i:s'),
            'end_time' => $booking->end_time ? $booking->end_time->format('Y-m-d H:i:s') : null,
        ]);

        return response()->json([
            'success' => true,
            'booking' => new BookingResource($booking),
        ]);
    }

    /**
     * Delete a booking (admin only)
     *
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function destroy($id)
    {
        $booking = Booking::find($id);

        if (!$booking) {
            return response()->json([
                'success' => false,
                'message' => 'Booking not found',
            ], 404);
        }

        // Store booking data before deletion
        $bookingId = $booking->id;
        $startTime = $booking->start_time->format('Y-m-d H:i:s');
        $userName = $booking->user_name;

        $booking->delete();

        // Broadcast the event to all connected clients
        broadcast(new BookingDeleted($bookingId, $startTime, $userName))->toOthers();

        // Also broadcast via SSE
        SseController::broadcastEvent('booking.deleted', [
            'id' => $bookingId,
            'start_time' => $startTime,
            'user_name' => $userName,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Booking deleted successfully',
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
}
