import { useEffect, useRef, useCallback, useState } from 'react';
import { getSseClient } from '@/lib/sse-client';

/**
 * React hook for subscribing to Server-Sent Events
 *
 * @param eventType - The type of event to listen for (e.g., 'booking.created')
 * @param callback - Function to call when event is received
 * @param deps - Dependencies array (similar to useEffect)
 *
 * @example
 * useSSE('booking.created', (data) => {
 *   console.log('New booking:', data);
 *   fetchBookings();
 * }, [fetchBookings]);
 */
export function useSSE(
  eventType: string,
  callback: (data: any) => void,
  deps: React.DependencyList = []
): void {
  const callbackRef = useRef(callback);

  // Update callback ref when it changes
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    const client = getSseClient();

    // Create a stable callback that uses the ref
    const stableCallback = (data: any) => {
      callbackRef.current(data);
    };

    // Subscribe to the event
    const unsubscribe = client.on(eventType, stableCallback);

    // Cleanup on unmount
    return () => {
      unsubscribe();
    };
  }, [eventType, ...deps]);
}

/**
 * React hook for subscribing to multiple SSE events
 *
 * @param events - Object mapping event types to their callbacks
 * @param deps - Dependencies array (similar to useEffect)
 *
 * @example
 * useSSEMultiple({
 *   'booking.created': (data) => console.log('Created:', data),
 *   'booking.updated': (data) => console.log('Updated:', data),
 *   'booking.deleted': (data) => console.log('Deleted:', data),
 * }, []);
 */
export function useSSEMultiple(
  events: Record<string, (data: any) => void>,
  deps: React.DependencyList = []
): void {
  const eventsRef = useRef(events);

  // Update events ref when it changes
  useEffect(() => {
    eventsRef.current = events;
  }, [events]);

  useEffect(() => {
    const client = getSseClient();
    const unsubscribers: Array<() => void> = [];

    // Subscribe to all events
    Object.entries(events).forEach(([eventType, callback]) => {
      const stableCallback = (data: any) => {
        eventsRef.current[eventType]?.(data);
      };

      const unsubscribe = client.on(eventType, stableCallback);
      unsubscribers.push(unsubscribe);
    });

    // Cleanup all subscriptions on unmount
    return () => {
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, [Object.keys(events).sort().join(','), ...deps]);
}

/**
 * React hook to check SSE connection status
 *
 * @returns boolean indicating if SSE is connected
 *
 * @example
 * const isConnected = useSSEStatus();
 * return <div>Status: {isConnected ? 'Connected' : 'Disconnected'}</div>
 */
export function useSSEStatus(): boolean {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const client = getSseClient();

    // Check connection status periodically
    const checkConnection = () => {
      setIsConnected(client.isConnected());
    };

    // Initial check
    checkConnection();

    // Check every 2 seconds
    const interval = setInterval(checkConnection, 2000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  return isConnected;
}
