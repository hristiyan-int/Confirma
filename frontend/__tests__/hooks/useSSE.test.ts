import { renderHook, act, waitFor } from '@testing-library/react';
import { useSSE, useSSEMultiple, useSSEStatus } from '@/hooks/useSSE';

// Mock the SSE client
const mockOn = jest.fn(() => jest.fn());
const mockIsConnected = jest.fn(() => false);

jest.mock('@/lib/sse-client', () => ({
  getSseClient: () => ({
    on: mockOn,
    isConnected: mockIsConnected,
  }),
}));

describe('useSSE hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ==========================================
  // useSSE TESTS
  // ==========================================
  describe('useSSE', () => {
    it('should subscribe to SSE event on mount', () => {
      const callback = jest.fn();

      renderHook(() => useSSE('booking.created', callback));

      expect(mockOn).toHaveBeenCalledWith('booking.created', expect.any(Function));
    });

    it('should unsubscribe on unmount', () => {
      const unsubscribeMock = jest.fn();
      mockOn.mockReturnValueOnce(unsubscribeMock);

      const callback = jest.fn();
      const { unmount } = renderHook(() => useSSE('booking.created', callback));

      unmount();

      expect(unsubscribeMock).toHaveBeenCalled();
    });

    it('should use updated callback when it changes', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();

      const { rerender } = renderHook(
        ({ callback }) => useSSE('booking.created', callback),
        { initialProps: { callback: callback1 } }
      );

      rerender({ callback: callback2 });

      // The hook should update the callback ref
    });

    it('should resubscribe when event type changes', () => {
      const callback = jest.fn();
      const unsubscribeMock = jest.fn();
      mockOn.mockReturnValue(unsubscribeMock);

      const { rerender } = renderHook(
        ({ eventType }) => useSSE(eventType, callback),
        { initialProps: { eventType: 'booking.created' } }
      );

      expect(mockOn).toHaveBeenCalledWith('booking.created', expect.any(Function));

      rerender({ eventType: 'booking.updated' });

      expect(unsubscribeMock).toHaveBeenCalled();
      expect(mockOn).toHaveBeenCalledWith('booking.updated', expect.any(Function));
    });

    it('should handle empty dependencies array', () => {
      const callback = jest.fn();

      renderHook(() => useSSE('booking.created', callback, []));

      expect(mockOn).toHaveBeenCalled();
    });

    it('should resubscribe when dependencies change', () => {
      const callback = jest.fn();
      const unsubscribeMock = jest.fn();
      mockOn.mockReturnValue(unsubscribeMock);

      const { rerender } = renderHook(
        ({ dep }) => useSSE('booking.created', callback, [dep]),
        { initialProps: { dep: 'initial' } }
      );

      rerender({ dep: 'changed' });

      expect(unsubscribeMock).toHaveBeenCalled();
    });
  });

  // ==========================================
  // useSSEMultiple TESTS
  // ==========================================
  describe('useSSEMultiple', () => {
    it('should subscribe to multiple SSE events', () => {
      const events = {
        'booking.created': jest.fn(),
        'booking.updated': jest.fn(),
        'booking.deleted': jest.fn(),
      };

      renderHook(() => useSSEMultiple(events));

      expect(mockOn).toHaveBeenCalledWith('booking.created', expect.any(Function));
      expect(mockOn).toHaveBeenCalledWith('booking.updated', expect.any(Function));
      expect(mockOn).toHaveBeenCalledWith('booking.deleted', expect.any(Function));
    });

    it('should unsubscribe all events on unmount', () => {
      const unsubscribeMock = jest.fn();
      mockOn.mockReturnValue(unsubscribeMock);

      const events = {
        'booking.created': jest.fn(),
        'booking.updated': jest.fn(),
      };

      const { unmount } = renderHook(() => useSSEMultiple(events));

      unmount();

      expect(unsubscribeMock).toHaveBeenCalledTimes(2);
    });

    it('should handle empty events object', () => {
      renderHook(() => useSSEMultiple({}));

      // Should not throw
    });

    it('should handle single event', () => {
      const events = {
        'booking.created': jest.fn(),
      };

      renderHook(() => useSSEMultiple(events));

      expect(mockOn).toHaveBeenCalledTimes(1);
    });

    it('should resubscribe when event keys change', () => {
      const unsubscribeMock = jest.fn();
      mockOn.mockReturnValue(unsubscribeMock);

      const { rerender } = renderHook(
        ({ events }) => useSSEMultiple(events),
        {
          initialProps: {
            events: { 'booking.created': jest.fn() },
          },
        }
      );

      rerender({
        events: {
          'booking.created': jest.fn(),
          'booking.updated': jest.fn(),
        },
      });

      // Old subscription should be cleaned up
      expect(unsubscribeMock).toHaveBeenCalled();
    });
  });

  // ==========================================
  // useSSEStatus TESTS
  // ==========================================
  describe('useSSEStatus', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should return initial connection status', () => {
      mockIsConnected.mockReturnValue(false);

      const { result } = renderHook(() => useSSEStatus());

      expect(result.current).toBe(false);
    });

    it('should return true when connected', () => {
      mockIsConnected.mockReturnValue(true);

      const { result } = renderHook(() => useSSEStatus());

      expect(result.current).toBe(true);
    });

    it('should update status periodically', async () => {
      mockIsConnected
        .mockReturnValueOnce(false) // Initial check
        .mockReturnValueOnce(true); // After 2 seconds

      const { result } = renderHook(() => useSSEStatus());

      expect(result.current).toBe(false);

      act(() => {
        jest.advanceTimersByTime(2000);
      });

      // After 2 seconds, status should be checked again
      expect(mockIsConnected).toHaveBeenCalledTimes(2);
    });

    it('should cleanup interval on unmount', () => {
      const { unmount } = renderHook(() => useSSEStatus());

      unmount();

      // The interval should be cleared
      act(() => {
        jest.advanceTimersByTime(10000);
      });

      // isConnected should not be called after unmount
      // (beyond initial calls during mount)
    });
  });
});
