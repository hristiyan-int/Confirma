<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BlockedSlotController;
use App\Http\Controllers\Api\WebhookController;
use App\Http\Controllers\Api\SseController;

// Public routes
Route::get('/availability/{date}', [BookingController::class, 'getAvailability']);
Route::post('/availability', [BookingController::class, 'getAvailabilityPost']);
Route::post('/bookings', [BookingController::class, 'store']);
Route::get('/bookings/{id}', [BookingController::class, 'show']);
Route::delete('/bookings/{id}', [BookingController::class, 'cancel']);

// Server-Sent Events (SSE) for real-time updates
Route::get('/events/stream', [SseController::class, 'stream']);

// Admin routes (protected)
Route::middleware(['auth:sanctum'])->prefix('admin')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/bookings', [BookingController::class, 'index']);
    Route::put('/bookings/{id}', [BookingController::class, 'update']);
    Route::delete('/bookings/{id}', [BookingController::class, 'destroy']);
    Route::get('/bookings/history', [BookingController::class, 'history']);

    // Blocked slots management
    Route::resource('blocked-slots', BlockedSlotController::class);
});

// Admin login (public - not protected by auth)
Route::post('/admin/login', [AuthController::class, 'login']);

// Webhook endpoint for n8n
Route::post('/webhooks/booking', [WebhookController::class, 'handleBooking']);
