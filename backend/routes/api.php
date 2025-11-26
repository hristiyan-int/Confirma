<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BlockedSlotController;
use App\Http\Controllers\Api\WebhookController;
use App\Http\Controllers\Api\SseController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\AuditLogController;

// Public routes with rate limiting
// - Availability checks: 60 requests per minute (high traffic expected)
// - Booking operations: 10 requests per minute (prevent spam/abuse)
Route::middleware(['throttle:60,1'])->group(function () {
    Route::get('/availability/{date}', [BookingController::class, 'getAvailability']);
    Route::post('/availability', [BookingController::class, 'getAvailabilityPost']);
    Route::get('/bookings/{id}', [BookingController::class, 'show']);
});

Route::middleware(['throttle:60,1'])->group(function () {
    Route::post('/bookings', [BookingController::class, 'store']);
    Route::delete('/bookings/{id}', [BookingController::class, 'cancel']);
});

// Server-Sent Events (SSE) for real-time updates
Route::get('/events/stream', [SseController::class, 'stream']);

// Admin routes (protected)
Route::middleware(['auth:sanctum'])->prefix('admin')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/bookings', [BookingController::class, 'index']);
    Route::post('/bookings', [BookingController::class, 'adminStore']);
    Route::put('/bookings/{id}', [BookingController::class, 'update']);
    Route::delete('/bookings/{id}', [BookingController::class, 'destroy']);
    Route::get('/bookings/history', [BookingController::class, 'history']);

    // Blocked slots management
    Route::resource('blocked-slots', BlockedSlotController::class);

    // Users management
    Route::get('/users', [UserController::class, 'index']);
    Route::post('/users', [UserController::class, 'store']);
    Route::get('/users/{id}', [UserController::class, 'show']);
    Route::put('/users/{id}', [UserController::class, 'update']);
    Route::delete('/users/{id}', [UserController::class, 'destroy']);

    // Audit logs
    Route::get('/audit-logs', [AuditLogController::class, 'index']);

    // API Keys management
    Route::get('/api-keys', [AuthController::class, 'getApiKeys']);
    Route::post('/api-keys', [AuthController::class, 'createApiKey']);
    Route::delete('/api-keys/{id}', [AuthController::class, 'revokeApiKey']);
});

// Admin login (public - not protected by auth)
// Rate limited to 15 attempts per minute to prevent brute force attacks
Route::middleware(['throttle:15,1'])->group(function () {
    Route::post('/admin/login', [AuthController::class, 'login']);
});

// Webhook endpoint for n8n
Route::post('/webhooks/booking', [WebhookController::class, 'handleBooking']);
