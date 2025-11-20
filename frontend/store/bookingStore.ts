import { create } from 'zustand';
import { TimeSlot, SlotStatus } from '@/types';

interface AnchorRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface BookingStore {
  // State
  currentDate: Date;
  slots: TimeSlot[];
  selectedSlot: TimeSlot | null;
  sidebarOpen: boolean;
  isLoading: boolean;
  error: string | null;
  previewSlots: number[]; // Array of slot indices that will be affected by the booking
  anchorRect: AnchorRect | null; // Position of the clicked card for popup positioning

  // Actions
  setCurrentDate: (date: Date) => void;
  setSlots: (slots: TimeSlot[]) => void;
  selectSlot: (slot: TimeSlot, anchorRect?: AnchorRect) => void;
  closeSidebar: () => void;
  updateSlotStatus: (hour: number, status: SlotStatus, booking?: { id: number; user_name: string }) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  resetStore: () => void;
  setPreviewSlots: (slots: number[]) => void;
}

const initialState = {
  currentDate: new Date(),
  slots: [],
  selectedSlot: null,
  sidebarOpen: false,
  isLoading: false,
  error: null,
  previewSlots: [],
  anchorRect: null,
};

export const useBookingStore = create<BookingStore>((set, get) => ({
  ...initialState,

  setCurrentDate: (date: Date) => {
    set({ currentDate: date, selectedSlot: null, sidebarOpen: false });
  },

  setSlots: (slots: TimeSlot[]) => {
    set({ slots, error: null });
  },

  selectSlot: (slot: TimeSlot, anchorRect?: { top: number; left: number; width: number; height: number }) => {
    // Open sidebar for all slots
    set({ selectedSlot: slot, sidebarOpen: true, anchorRect: anchorRect || null });
  },

  closeSidebar: () => {
    set({ sidebarOpen: false, selectedSlot: null, previewSlots: [], anchorRect: null });
  },

  updateSlotStatus: (hour: number, status: SlotStatus, booking?: { id: number; user_name: string }) => {
    const { slots } = get();
    const updatedSlots = slots.map((slot) => {
      if (slot.hour === hour) {
        return {
          ...slot,
          status,
          bookingId: booking?.id,
          userName: booking?.user_name,
        };
      }
      return slot;
    });
    set({ slots: updatedSlots });
  },

  setLoading: (loading: boolean) => {
    set({ isLoading: loading });
  },

  setError: (error: string | null) => {
    set({ error, isLoading: false });
  },

  resetStore: () => {
    set(initialState);
  },

  setPreviewSlots: (slots: number[]) => {
    set({ previewSlots: slots });
  },
}));
