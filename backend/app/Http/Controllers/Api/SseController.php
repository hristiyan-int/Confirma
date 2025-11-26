<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class SseController extends Controller
{
    /**
     * Stream Server-Sent Events for real-time booking updates
     *
     * This endpoint maintains a long-lived HTTP connection and sends events
     * to the client as they occur. Events are stored in cache and broadcast
     * to all connected clients.
     */
    public function stream(Request $request)
    {
        // Get Last-Event-ID from header (sent automatically by browser on reconnection)
        // or from query parameter (sent by client on manual reconnection)
        $lastEventIdFromHeader = $request->header('Last-Event-ID')
            ?? $request->query('lastEventId', 0);

        // Set headers for SSE
        return response()->stream(function () use ($lastEventIdFromHeader) {
            // Send headers
            header('Content-Type: text/event-stream');
            header('Cache-Control: no-cache');
            header('Connection: keep-alive');
            header('X-Accel-Buffering: no'); // Disable nginx buffering

            // Send initial connection confirmation
            echo "event: connected\n";
            echo "data: " . json_encode(['message' => 'Connected to SSE stream']) . "\n\n";
            ob_flush();
            flush();

            // Use Last-Event-ID from header to resume from where client left off
            $lastEventId = (int) $lastEventIdFromHeader;
            $startTime = time();
            $maxDuration = 15; // Close connection after 15 seconds to free up PHP worker faster
            $iterations = 0;
            $maxIterations = 30; // Safety limit: 30 iterations * 0.5s = 15 seconds

            // Keep connection alive and check for new events
            while ($iterations < $maxIterations && (time() - $startTime) < $maxDuration) {
                // Check if connection is still alive
                if (connection_aborted()) {
                    break;
                }

                // Get events from cache
                $events = Cache::get('sse_events', []);

                // Send any new events
                foreach ($events as $event) {
                    if ($event['id'] > $lastEventId) {
                        echo "event: {$event['type']}\n";
                        echo "data: " . json_encode($event['data']) . "\n";
                        echo "id: {$event['id']}\n\n";
                        ob_flush();
                        flush();
                        $lastEventId = $event['id'];
                    }
                }

                // Send heartbeat to keep connection alive
                echo ": heartbeat\n\n";
                ob_flush();
                flush();

                // Sleep for a short time before checking again
                usleep(500000); // 0.5 seconds
                $iterations++;

                // Clean up old events (keep last 100)
                if (count($events) > 100) {
                    $events = array_slice($events, -100);
                    Cache::put('sse_events', $events, 3600);
                }
            }

            // Send reconnect hint to client
            echo "event: reconnect\n";
            echo "data: " . json_encode(['message' => 'Connection timeout, please reconnect']) . "\n\n";
            ob_flush();
            flush();
        }, 200, [
            'Content-Type' => 'text/event-stream',
            'Cache-Control' => 'no-cache',
            'Connection' => 'keep-alive',
            'X-Accel-Buffering' => 'no',
        ]);
    }

    /**
     * Broadcast an event to all SSE clients
     * This is called internally by event listeners
     */
    public static function broadcastEvent(string $type, array $data)
    {
        // Use atomic lock to prevent race conditions with file cache
        $lock = Cache::lock('sse_events_lock', 2);

        try {
            // Wait up to 1 second to acquire lock, skip if can't get it
            if ($lock->block(1)) {
                $events = Cache::get('sse_events', []);

                $eventId = count($events) > 0 ? end($events)['id'] + 1 : 1;

                $events[] = [
                    'id' => $eventId,
                    'type' => $type,
                    'data' => $data,
                    'timestamp' => now()->toIso8601String(),
                ];

                // Keep only last 100 events
                if (count($events) > 100) {
                    $events = array_slice($events, -100);
                }

                Cache::put('sse_events', $events, 3600); // 1 hour TTL
            }
        } catch (\Exception $e) {
            // Log but don't fail the main request if SSE broadcast fails
            \Illuminate\Support\Facades\Log::warning('SSE broadcast failed', [
                'type' => $type,
                'error' => $e->getMessage(),
            ]);
        } finally {
            $lock?->release();
        }
    }
}
