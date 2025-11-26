'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useBookingStore } from '@/store/bookingStore';
import { bookingAPI } from '@/lib/api';
import { formatDateToAPI } from '@/lib/utils';
import { DailyViewV2 } from '@/components/booking/DailyViewV2';
import { PopUpV2 } from '@/components/booking/PopUpV2';
import { TimeSlot } from '@/types';
import toast, { Toaster, ToastBar } from 'react-hot-toast';
import { X } from 'lucide-react';
import { useSSEMultiple } from '@/hooks/useSSE';

// V2 VERSION - This is the new version of the home page for updates
// You can modify this component freely while the original remains intact

export default function HomePageV2() {
  const {
    currentDate,
    setCurrentDate,
    setSlots,
    selectedSlot,
    sidebarOpen,
    closeSidebar,
    setLoading,
    setError,
    isLoading,
  } = useBookingStore();

  // Ref for debouncing SSE-triggered reloads
  const reloadTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Debounced reload for SSE events - prevents multiple rapid API calls
  const debouncedReload = useCallback(() => {
    if (reloadTimeoutRef.current) {
      clearTimeout(reloadTimeoutRef.current);
    }
    reloadTimeoutRef.current = setTimeout(() => {
      loadAvailability();
      reloadTimeoutRef.current = null;
    }, 300); // 300ms debounce
  }, [currentDate]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (reloadTimeoutRef.current) {
        clearTimeout(reloadTimeoutRef.current);
      }
    };
  }, []);

  // Load availability when date changes
  useEffect(() => {
    loadAvailability();
  }, [currentDate]);

  // Listen for real-time booking events via SSE
  useSSEMultiple({
    'booking.created': (data: any) => {
      debouncedReload();
    },
    'booking.updated': (data: any) => {
      debouncedReload();
    },
    'booking.deleted': (data: any) => {
      debouncedReload();
    },
  }, [currentDate, debouncedReload]);

  const loadAvailability = async () => {
    setLoading(true);
    setError(null);

    try {
      const dateStr = formatDateToAPI(currentDate);
      const response = await bookingAPI.getAvailability(dateStr);

      // The API returns { success, date, slots }
      const availabilityData = response.data;

      // Map the booking data to our TimeSlot format
      const mappedSlots = availabilityData.slots.map((slot: any) => ({
        hour: slot.hour,
        time: slot.time,
        datetime: slot.datetime,
        status: slot.status,
        bookingId: slot.booking?.id,
        userName: slot.booking?.user_name,
        inviteeEmails: slot.booking?.invitee_emails || [],
      }));

      setSlots(mappedSlots);
    } catch (error: any) {
      console.error('Error loading availability:', error);
      const errorMessage = error.response?.data?.message || 'Неуспешно зареждане на наличността';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSlotClick = (slot: TimeSlot, event?: React.MouseEvent<HTMLElement>) => {
    // Get the card's bounding rect for popup positioning
    let anchorRect = undefined;
    if (event?.currentTarget) {
      const rect = event.currentTarget.getBoundingClientRect();
      anchorRect = {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      };
    }
    // Open sidebar for both available and reserved slots
    useBookingStore.getState().selectSlot(slot, anchorRect);
  };

  const handleDateChange = (newDate: Date) => {
    setCurrentDate(newDate);
  };

  return (
    <div className="h-dvh bg-gradient-to-br from-[#C5DFF8] via-[#D6E9F5] to-[#E8F3F8] flex flex-col overflow-hidden max-h-screen">
      {/* Toast notifications */}
      <Toaster
        position="top-center"
        gutter={12}
        toastOptions={{
          duration: 4000,
          style: {
            background: '#fff',
            color: '#0f172a',
            borderRadius: '12px',
            padding: '16px',
            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
          },
          success: {
            iconTheme: {
              primary: '#10b981',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      >
        {(t) => (
          <ToastBar toast={t}>
            {({ icon, message }) => (
              <div style={{ display: 'flex', alignItems: 'center', width: '100%', position: 'relative' }}>
                {icon}
                <div style={{ flex: 1, marginLeft: '12px' }}>{message}</div>
                <button
                  onClick={() => toast.dismiss(t.id)}
                  className="toast-close-btn"
                  style={{
                    marginLeft: '12px',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '4px',
                    transition: 'background-color 0.2s',
                    color: '#64748b',
                  }}
                  aria-label="Затвори известие"
                >
                  <X size={16} />
                </button>
              </div>
            )}
          </ToastBar>
        )}
      </Toaster>

      {/* Main Content */}
      <main
        className="flex-1 h-dvh w-full flex items-center justify-center overflow-hidden"
        style={{ padding: 'clamp(1rem, 3vmin, 4rem)' }}
      >
        {/* Time Slots Grid Container */}
        <div className="w-full h-full">
          <DailyViewV2
            onSlotClick={handleSlotClick}
            currentDate={currentDate}
            onDateChange={handleDateChange}
          />
        </div>
      </main>

      {/* Popup for slot details */}
      <PopUpV2
        isOpen={sidebarOpen}
        slot={selectedSlot}
        currentDate={currentDate}
        onClose={closeSidebar}
      />
    </div>
  );
}
