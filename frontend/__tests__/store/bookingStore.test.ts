import { useBookingStore } from '@/store/bookingStore';
import { TimeSlot, SlotStatus } from '@/types';
import { act } from '@testing-library/react';

describe('bookingStore', () => {
  beforeEach(() => {
    // Reset the store before each test
    act(() => {
      useBookingStore.getState().resetStore();
    });
  });

  // ==========================================
  // INITIAL STATE TESTS
  // ==========================================
  describe('initial state', () => {
    it('should have correct initial state', () => {
      const state = useBookingStore.getState();

      expect(state.currentDate).toBeInstanceOf(Date);
      expect(state.slots).toEqual([]);
      expect(state.selectedSlot).toBeNull();
      expect(state.sidebarOpen).toBe(false);
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeNull();
      expect(state.previewSlots).toEqual([]);
      expect(state.anchorRect).toBeNull();
    });
  });

  // ==========================================
  // setCurrentDate() TESTS
  // ==========================================
  describe('setCurrentDate', () => {
    it('should update current date', () => {
      const newDate = new Date(2025, 5, 15);

      act(() => {
        useBookingStore.getState().setCurrentDate(newDate);
      });

      expect(useBookingStore.getState().currentDate).toEqual(newDate);
    });

    it('should reset selectedSlot when date changes', () => {
      // Set up a selected slot
      const slot: TimeSlot = { hour: 10, time: '10:00', status: 'available' };
      act(() => {
        useBookingStore.getState().selectSlot(slot);
      });

      expect(useBookingStore.getState().selectedSlot).not.toBeNull();

      // Change date
      act(() => {
        useBookingStore.getState().setCurrentDate(new Date(2025, 5, 16));
      });

      expect(useBookingStore.getState().selectedSlot).toBeNull();
    });

    it('should close sidebar when date changes', () => {
      // Open sidebar
      const slot: TimeSlot = { hour: 10, time: '10:00', status: 'available' };
      act(() => {
        useBookingStore.getState().selectSlot(slot);
      });

      expect(useBookingStore.getState().sidebarOpen).toBe(true);

      // Change date
      act(() => {
        useBookingStore.getState().setCurrentDate(new Date(2025, 5, 16));
      });

      expect(useBookingStore.getState().sidebarOpen).toBe(false);
    });
  });

  // ==========================================
  // setSlots() TESTS
  // ==========================================
  describe('setSlots', () => {
    it('should update slots', () => {
      const slots: TimeSlot[] = [
        { hour: 9, time: '09:00', status: 'available' },
        { hour: 10, time: '10:00', status: 'reserved', userName: 'Test User' },
        { hour: 11, time: '11:00', status: 'blocked' },
      ];

      act(() => {
        useBookingStore.getState().setSlots(slots);
      });

      expect(useBookingStore.getState().slots).toEqual(slots);
    });

    it('should clear error when setting slots', () => {
      // Set an error first
      act(() => {
        useBookingStore.getState().setError('Some error');
      });

      expect(useBookingStore.getState().error).toBe('Some error');

      // Set slots
      act(() => {
        useBookingStore.getState().setSlots([]);
      });

      expect(useBookingStore.getState().error).toBeNull();
    });

    it('should handle empty array', () => {
      act(() => {
        useBookingStore.getState().setSlots([]);
      });

      expect(useBookingStore.getState().slots).toEqual([]);
    });
  });

  // ==========================================
  // selectSlot() TESTS
  // ==========================================
  describe('selectSlot', () => {
    it('should set selected slot', () => {
      const slot: TimeSlot = { hour: 10, time: '10:00', status: 'available' };

      act(() => {
        useBookingStore.getState().selectSlot(slot);
      });

      expect(useBookingStore.getState().selectedSlot).toEqual(slot);
    });

    it('should open sidebar', () => {
      const slot: TimeSlot = { hour: 10, time: '10:00', status: 'available' };

      act(() => {
        useBookingStore.getState().selectSlot(slot);
      });

      expect(useBookingStore.getState().sidebarOpen).toBe(true);
    });

    it('should set anchor rect when provided', () => {
      const slot: TimeSlot = { hour: 10, time: '10:00', status: 'available' };
      const anchorRect = { top: 100, left: 200, width: 150, height: 80 };

      act(() => {
        useBookingStore.getState().selectSlot(slot, anchorRect);
      });

      expect(useBookingStore.getState().anchorRect).toEqual(anchorRect);
    });

    it('should set anchor rect to null when not provided', () => {
      const slot: TimeSlot = { hour: 10, time: '10:00', status: 'available' };

      act(() => {
        useBookingStore.getState().selectSlot(slot);
      });

      expect(useBookingStore.getState().anchorRect).toBeNull();
    });

    it('should allow selecting reserved slots', () => {
      const reservedSlot: TimeSlot = {
        hour: 10,
        time: '10:00',
        status: 'reserved',
        bookingId: 1,
        userName: 'Test User',
      };

      act(() => {
        useBookingStore.getState().selectSlot(reservedSlot);
      });

      expect(useBookingStore.getState().selectedSlot).toEqual(reservedSlot);
    });
  });

  // ==========================================
  // closeSidebar() TESTS
  // ==========================================
  describe('closeSidebar', () => {
    it('should close sidebar', () => {
      // Open sidebar first
      const slot: TimeSlot = { hour: 10, time: '10:00', status: 'available' };
      act(() => {
        useBookingStore.getState().selectSlot(slot);
      });

      expect(useBookingStore.getState().sidebarOpen).toBe(true);

      // Close sidebar
      act(() => {
        useBookingStore.getState().closeSidebar();
      });

      expect(useBookingStore.getState().sidebarOpen).toBe(false);
    });

    it('should clear selected slot', () => {
      const slot: TimeSlot = { hour: 10, time: '10:00', status: 'available' };
      act(() => {
        useBookingStore.getState().selectSlot(slot);
      });

      act(() => {
        useBookingStore.getState().closeSidebar();
      });

      expect(useBookingStore.getState().selectedSlot).toBeNull();
    });

    it('should clear preview slots', () => {
      act(() => {
        useBookingStore.getState().setPreviewSlots([10, 11, 12]);
      });

      act(() => {
        useBookingStore.getState().closeSidebar();
      });

      expect(useBookingStore.getState().previewSlots).toEqual([]);
    });

    it('should clear anchor rect', () => {
      const slot: TimeSlot = { hour: 10, time: '10:00', status: 'available' };
      const anchorRect = { top: 100, left: 200, width: 150, height: 80 };

      act(() => {
        useBookingStore.getState().selectSlot(slot, anchorRect);
      });

      act(() => {
        useBookingStore.getState().closeSidebar();
      });

      expect(useBookingStore.getState().anchorRect).toBeNull();
    });
  });

  // ==========================================
  // updateSlotStatus() TESTS
  // ==========================================
  describe('updateSlotStatus', () => {
    beforeEach(() => {
      const slots: TimeSlot[] = [
        { hour: 9, time: '09:00', status: 'available' },
        { hour: 10, time: '10:00', status: 'available' },
        { hour: 11, time: '11:00', status: 'available' },
      ];
      act(() => {
        useBookingStore.getState().setSlots(slots);
      });
    });

    it('should update slot status to reserved', () => {
      act(() => {
        useBookingStore.getState().updateSlotStatus(10, 'reserved', { id: 1, user_name: 'Test User' });
      });

      const slot = useBookingStore.getState().slots.find((s) => s.hour === 10);
      expect(slot?.status).toBe('reserved');
      expect(slot?.bookingId).toBe(1);
      expect(slot?.userName).toBe('Test User');
    });

    it('should update slot status to available', () => {
      // First make it reserved
      act(() => {
        useBookingStore.getState().updateSlotStatus(10, 'reserved', { id: 1, user_name: 'Test User' });
      });

      // Then make it available again
      act(() => {
        useBookingStore.getState().updateSlotStatus(10, 'available');
      });

      const slot = useBookingStore.getState().slots.find((s) => s.hour === 10);
      expect(slot?.status).toBe('available');
      expect(slot?.bookingId).toBeUndefined();
      expect(slot?.userName).toBeUndefined();
    });

    it('should update slot status to blocked', () => {
      act(() => {
        useBookingStore.getState().updateSlotStatus(10, 'blocked');
      });

      const slot = useBookingStore.getState().slots.find((s) => s.hour === 10);
      expect(slot?.status).toBe('blocked');
    });

    it('should not affect other slots', () => {
      act(() => {
        useBookingStore.getState().updateSlotStatus(10, 'reserved', { id: 1, user_name: 'Test User' });
      });

      const slot9 = useBookingStore.getState().slots.find((s) => s.hour === 9);
      const slot11 = useBookingStore.getState().slots.find((s) => s.hour === 11);

      expect(slot9?.status).toBe('available');
      expect(slot11?.status).toBe('available');
    });

    it('should handle non-existent hour gracefully', () => {
      act(() => {
        useBookingStore.getState().updateSlotStatus(99, 'reserved');
      });

      // Should not throw and slots should remain unchanged
      expect(useBookingStore.getState().slots).toHaveLength(3);
    });
  });

  // ==========================================
  // setLoading() TESTS
  // ==========================================
  describe('setLoading', () => {
    it('should set loading to true', () => {
      act(() => {
        useBookingStore.getState().setLoading(true);
      });

      expect(useBookingStore.getState().isLoading).toBe(true);
    });

    it('should set loading to false', () => {
      act(() => {
        useBookingStore.getState().setLoading(true);
      });

      act(() => {
        useBookingStore.getState().setLoading(false);
      });

      expect(useBookingStore.getState().isLoading).toBe(false);
    });
  });

  // ==========================================
  // setError() TESTS
  // ==========================================
  describe('setError', () => {
    it('should set error message', () => {
      act(() => {
        useBookingStore.getState().setError('Something went wrong');
      });

      expect(useBookingStore.getState().error).toBe('Something went wrong');
    });

    it('should set loading to false when error is set', () => {
      act(() => {
        useBookingStore.getState().setLoading(true);
      });

      act(() => {
        useBookingStore.getState().setError('Error occurred');
      });

      expect(useBookingStore.getState().isLoading).toBe(false);
    });

    it('should clear error when set to null', () => {
      act(() => {
        useBookingStore.getState().setError('Error');
      });

      act(() => {
        useBookingStore.getState().setError(null);
      });

      expect(useBookingStore.getState().error).toBeNull();
    });
  });

  // ==========================================
  // resetStore() TESTS
  // ==========================================
  describe('resetStore', () => {
    it('should reset all state to initial values', () => {
      // Set up some state
      const slot: TimeSlot = { hour: 10, time: '10:00', status: 'available' };
      act(() => {
        useBookingStore.getState().setCurrentDate(new Date(2025, 5, 15));
        useBookingStore.getState().setSlots([slot]);
        useBookingStore.getState().selectSlot(slot);
        useBookingStore.getState().setLoading(true);
        useBookingStore.getState().setError('Error');
        useBookingStore.getState().setPreviewSlots([10, 11]);
      });

      // Reset
      act(() => {
        useBookingStore.getState().resetStore();
      });

      const state = useBookingStore.getState();
      expect(state.slots).toEqual([]);
      expect(state.selectedSlot).toBeNull();
      expect(state.sidebarOpen).toBe(false);
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeNull();
      expect(state.previewSlots).toEqual([]);
      expect(state.anchorRect).toBeNull();
    });
  });

  // ==========================================
  // setPreviewSlots() TESTS
  // ==========================================
  describe('setPreviewSlots', () => {
    it('should set preview slots', () => {
      act(() => {
        useBookingStore.getState().setPreviewSlots([10, 11, 12]);
      });

      expect(useBookingStore.getState().previewSlots).toEqual([10, 11, 12]);
    });

    it('should handle empty array', () => {
      act(() => {
        useBookingStore.getState().setPreviewSlots([10, 11]);
      });

      act(() => {
        useBookingStore.getState().setPreviewSlots([]);
      });

      expect(useBookingStore.getState().previewSlots).toEqual([]);
    });

    it('should handle single slot', () => {
      act(() => {
        useBookingStore.getState().setPreviewSlots([10]);
      });

      expect(useBookingStore.getState().previewSlots).toEqual([10]);
    });
  });
});
