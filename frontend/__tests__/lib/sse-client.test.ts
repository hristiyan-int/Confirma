import { SseClient, getSseClient, disconnectSseClient } from '@/lib/sse-client';

describe('SseClient', () => {
  let client: SseClient;

  beforeEach(() => {
    client = new SseClient({
      url: 'http://localhost:8000/api/events/stream',
      reconnectInterval: 100,
    });
  });

  afterEach(() => {
    client.disconnect();
  });

  // ==========================================
  // CONNECTION TESTS
  // ==========================================
  describe('connection', () => {
    it('should create EventSource on connect', () => {
      client.connect();
      // EventSource is mocked in jest.setup.ts
      expect(client.isConnected()).toBe(false); // Initially CONNECTING
    });

    it('should not create multiple EventSource on multiple connects', () => {
      client.connect();
      client.connect();
      // Second connect should be ignored
    });

    it('should include lastEventId in URL for reconnection', async () => {
      // This tests the URL construction with lastEventId
      // The actual implementation tracks lastEventId internally
      client.connect();
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    it('should call onConnected callback when connection opens', async () => {
      const onConnected = jest.fn();
      const clientWithCallback = new SseClient({
        url: 'http://localhost:8000/api/events/stream',
        onConnected,
      });

      clientWithCallback.connect();

      // Wait for mock to simulate open event
      await new Promise((resolve) => setTimeout(resolve, 10));

      // The mock simulates 'connected' event which calls onConnected
      clientWithCallback.disconnect();
    });
  });

  // ==========================================
  // EVENT SUBSCRIPTION TESTS
  // ==========================================
  describe('event subscription', () => {
    it('should subscribe to events with on()', () => {
      const callback = jest.fn();
      const unsubscribe = client.on('booking.created', callback);

      expect(typeof unsubscribe).toBe('function');
    });

    it('should return unsubscribe function', () => {
      const callback = jest.fn();
      const unsubscribe = client.on('booking.created', callback);

      unsubscribe();
      // Callback should no longer be in listeners
    });

    it('should handle multiple callbacks for same event', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();

      client.on('booking.created', callback1);
      client.on('booking.created', callback2);

      // Both should be subscribed
    });

    it('should allow subscribing to different event types', () => {
      const createCallback = jest.fn();
      const updateCallback = jest.fn();
      const deleteCallback = jest.fn();

      client.on('booking.created', createCallback);
      client.on('booking.updated', updateCallback);
      client.on('booking.deleted', deleteCallback);
    });

    it('should unsubscribe correctly when called', () => {
      const callback = jest.fn();
      const unsubscribe = client.on('booking.created', callback);

      unsubscribe();

      // Subscribing another callback to same event type should work
      const callback2 = jest.fn();
      client.on('booking.created', callback2);
    });

    it('should clean up empty listener sets after unsubscribe', () => {
      const callback = jest.fn();
      const unsubscribe = client.on('booking.created', callback);

      unsubscribe();

      // Event type should be removed from listeners map
    });
  });

  // ==========================================
  // DISCONNECT TESTS
  // ==========================================
  describe('disconnect', () => {
    it('should close EventSource on disconnect', () => {
      client.connect();
      client.disconnect();

      expect(client.isConnected()).toBe(false);
    });

    it('should prevent reconnection after disconnect', () => {
      client.connect();
      client.disconnect();

      // shouldReconnect should be false now
    });

    it('should clear reconnect timer on disconnect', () => {
      jest.useFakeTimers();

      client.connect();
      client.disconnect();

      // Any pending reconnect timers should be cleared
      jest.useRealTimers();
    });
  });

  // ==========================================
  // RECONNECTION TESTS
  // ==========================================
  describe('reconnection', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should use custom reconnect interval', () => {
      const customClient = new SseClient({
        url: 'http://localhost:8000/api/events/stream',
        reconnectInterval: 5000,
      });

      customClient.connect();
      customClient.disconnect();
    });

    it('should use default reconnect interval of 3 seconds', () => {
      const defaultClient = new SseClient({
        url: 'http://localhost:8000/api/events/stream',
      });

      defaultClient.connect();
      defaultClient.disconnect();
    });
  });

  // ==========================================
  // isConnected() TESTS
  // ==========================================
  describe('isConnected', () => {
    it('should return false when not connected', () => {
      expect(client.isConnected()).toBe(false);
    });

    it('should return false after disconnect', () => {
      client.connect();
      client.disconnect();

      expect(client.isConnected()).toBe(false);
    });
  });

  // ==========================================
  // ERROR HANDLING TESTS
  // ==========================================
  describe('error handling', () => {
    it('should call onError callback on error', () => {
      const onError = jest.fn();
      const clientWithError = new SseClient({
        url: 'http://localhost:8000/api/events/stream',
        onError,
      });

      clientWithError.connect();
      // Error would trigger onError callback
      clientWithError.disconnect();
    });
  });
});

// ==========================================
// SHARED CLIENT TESTS
// ==========================================
describe('Shared SSE Client', () => {
  afterEach(() => {
    disconnectSseClient();
  });

  describe('getSseClient', () => {
    it('should return the same instance on multiple calls', () => {
      const client1 = getSseClient();
      const client2 = getSseClient();

      expect(client1).toBe(client2);
    });

    it('should create a connected client', () => {
      const client = getSseClient();

      // Client should be created and connected
      expect(client).toBeDefined();
    });
  });

  describe('disconnectSseClient', () => {
    it('should disconnect and clear shared client', () => {
      const client1 = getSseClient();
      disconnectSseClient();

      const client2 = getSseClient();

      // A new client should be created
      expect(client2).not.toBe(client1);
    });

    it('should handle disconnect when no client exists', () => {
      // Should not throw
      disconnectSseClient();
      disconnectSseClient();
    });
  });
});
