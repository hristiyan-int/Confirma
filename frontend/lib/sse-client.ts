/**
 * SSE (Server-Sent Events) Client
 * Handles real-time event streaming from the backend
 */

type EventCallback = (data: any) => void;

interface SseClientOptions {
  url: string;
  onConnected?: () => void;
  onError?: (error: Event) => void;
  reconnectInterval?: number;
}

export class SseClient {
  private eventSource: EventSource | null = null;
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private options: SseClientOptions;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private shouldReconnect: boolean = true;
  private lastEventId: string = '';

  constructor(options: SseClientOptions) {
    this.options = {
      reconnectInterval: 3000, // 3 seconds default
      ...options,
    };
  }

  /**
   * Connect to the SSE stream
   */
  connect(): void {
    if (this.eventSource) {
      return; // Already connected
    }

    try {
      // Include lastEventId as query parameter to resume from where we left off
      const url = this.lastEventId
        ? `${this.options.url}?lastEventId=${this.lastEventId}`
        : this.options.url;

      this.eventSource = new EventSource(url, {
        withCredentials: false,
      });

      // Handle connection opened
      this.eventSource.addEventListener('open', () => {
        if (this.reconnectTimer) {
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }
      });

      // Handle connection confirmation from server
      this.eventSource.addEventListener('connected', (event) => {
        const data = JSON.parse((event as MessageEvent).data);
        this.options.onConnected?.();
      });

      // Handle server-initiated reconnect (timeout - this is normal behavior)
      this.eventSource.addEventListener('reconnect', (event) => {
        const data = JSON.parse((event as MessageEvent).data);
        // Close current connection and reconnect
        if (this.eventSource) {
          this.eventSource.close();
          this.eventSource = null;
        }
        if (this.shouldReconnect) {
          this.handleReconnect();
        }
      });

      // Handle errors
      this.eventSource.addEventListener('error', (event) => {
        this.options.onError?.(event);

        // Try to reconnect
        if (this.shouldReconnect) {
          this.handleReconnect();
        }
      });

      // Register all existing event listeners
      this.listeners.forEach((callbacks, eventType) => {
        this.registerEventListener(eventType);
      });

    } catch (error) {
      if (this.shouldReconnect) {
        this.handleReconnect();
      }
    }
  }

  /**
   * Handle automatic reconnection
   */
  private handleReconnect(): void {
    if (this.reconnectTimer) {
      return; // Reconnect already scheduled
    }

    this.reconnectTimer = setTimeout(() => {
      if (this.eventSource) {
        this.eventSource.close();
        this.eventSource = null;
      }
      this.reconnectTimer = null;
      this.connect();
    }, this.options.reconnectInterval);
  }

  /**
   * Register a listener for a specific event type
   */
  private registerEventListener(eventType: string): void {
    if (!this.eventSource) return;

    this.eventSource.addEventListener(eventType, (event) => {
      const messageEvent = event as MessageEvent;
      const data = JSON.parse(messageEvent.data);

      // Track the last event ID for reconnection
      if (messageEvent.lastEventId) {
        this.lastEventId = messageEvent.lastEventId;
      }

      // Notify all callbacks for this event type
      const callbacks = this.listeners.get(eventType);
      if (callbacks) {
        callbacks.forEach(callback => callback(data));
      }
    });
  }

  /**
   * Subscribe to a specific event type
   */
  on(eventType: string, callback: EventCallback): () => void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
      if (this.eventSource) {
        this.registerEventListener(eventType);
      }
    }

    this.listeners.get(eventType)!.add(callback);

    // Return unsubscribe function
    return () => {
      const callbacks = this.listeners.get(eventType);
      if (callbacks) {
        callbacks.delete(callback);
        if (callbacks.size === 0) {
          this.listeners.delete(eventType);
        }
      }
    };
  }

  /**
   * Disconnect from the SSE stream
   */
  disconnect(): void {
    this.shouldReconnect = false;

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
  }

  /**
   * Check if currently connected
   */
  isConnected(): boolean {
    return this.eventSource !== null && this.eventSource.readyState === EventSource.OPEN;
  }
}

/**
 * Create a shared SSE client instance
 */
let sharedClient: SseClient | null = null;

export function getSseClient(): SseClient {
  if (!sharedClient) {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://hbashkehayov.softart.work/api';
    sharedClient = new SseClient({
      url: `${apiUrl}/events/stream`,
      reconnectInterval: 3000,
    });
    sharedClient.connect();
  }
  return sharedClient;
}

/**
 * Disconnect the shared SSE client
 */
export function disconnectSseClient(): void {
  if (sharedClient) {
    sharedClient.disconnect();
    sharedClient = null;
  }
}
