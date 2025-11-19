'use client';

import { useState, useEffect, Fragment, useRef } from 'react';
import { createPortal } from 'react-dom';
import { TimeSlot } from '@/types';
import { formatDateToAPI } from '@/lib/utils';
import { format } from 'date-fns';
import { bg } from 'date-fns/locale';
import { bookingAPI } from '@/lib/api';
import { useBookingStore } from '@/store/bookingStore';
import toast from 'react-hot-toast';
import { ChevronDown, Check } from 'lucide-react';
import { Listbox, Transition } from '@headlessui/react';

interface BookingSidebarProps {
  isOpen: boolean;
  slot?: TimeSlot | null;
  currentDate: Date;
  onClose: () => void;
  mode?: 'booking' | 'menu';
  menuContent?: React.ReactNode;
}

export function BookingSidebar({ isOpen, slot = null, currentDate, onClose, mode = 'booking', menuContent }: BookingSidebarProps) {
  const [userName, setUserName] = useState('');
  const [duration, setDuration] = useState(30); // Duration in minutes (default 30)
  const [isBooking, setIsBooking] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [shouldAnimate, setShouldAnimate] = useState(false);
  const [currentSlot, setCurrentSlot] = useState<TimeSlot | null>(slot);
  const { updateSlotStatus, setPreviewSlots } = useBookingStore();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [buttonRect, setButtonRect] = useState<DOMRect | null>(null);

  // Calculate maximum available duration until 18:00
  const getMaxDuration = () => {
    if (!currentSlot) return 30;
    const [hours, minutes] = currentSlot.time.split(':').map(Number);
    const currentMinutes = hours * 60 + minutes;
    const endOfDayMinutes = 18 * 60; // 18:00 in minutes
    return endOfDayMinutes - currentMinutes;
  };

  // Calculate end time based on duration
  const getEndTime = () => {
    if (!currentSlot) return '';
    const [hours, minutes] = currentSlot.time.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes + duration;
    const endHours = Math.floor(totalMinutes / 60);
    const endMinutes = totalMinutes % 60;
    return `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;
  };

  // Get available end time options based on start time (all 30-min intervals up to 18:00)
  const getDurationOptions = (): { value: number; label: string }[] => {
    const maxDuration = getMaxDuration();
    const options: { value: number; label: string }[] = [];

    if (!currentSlot) return options;

    const [startHours, startMinutes] = currentSlot.time.split(':').map(Number);

    // Generate options in 30-minute intervals, showing end times
    for (let minutes = 30; minutes <= maxDuration; minutes += 30) {
      const totalMinutes = startHours * 60 + startMinutes + minutes;
      const endHours = Math.floor(totalMinutes / 60);
      const endMinutes = totalMinutes % 60;
      const endTime = `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;

      options.push({
        value: minutes,
        label: endTime
      });
    }

    return options;
  };

  // Store slot data locally so it persists during exit animation
  useEffect(() => {
    if (slot) {
      setCurrentSlot(slot);
      // Adjust duration if it exceeds the maximum available for the new slot
      const maxDuration = getMaxDuration();
      if (duration > maxDuration) {
        setDuration(Math.min(30, maxDuration)); // Reset to 30 or max available
      }
    }
  }, [slot]);

  // Adjust duration when slot changes to ensure it doesn't exceed 18:00
  useEffect(() => {
    if (currentSlot) {
      const maxDuration = getMaxDuration();
      if (duration > maxDuration) {
        const availableOptions = getDurationOptions();
        if (availableOptions.length > 0) {
          setDuration(availableOptions[0].value);
        }
      }
    }
  }, [currentSlot]);

  // Update preview slots when duration or slot changes
  useEffect(() => {
    if (currentSlot && isOpen) {
      const numberOfSlots = duration / 30; // Each slot is 30 minutes
      const previewIndices = [];

      for (let i = 0; i < numberOfSlots; i++) {
        previewIndices.push(currentSlot.hour + i);
      }

      setPreviewSlots(previewIndices);
    } else {
      setPreviewSlots([]);
    }
  }, [currentSlot, duration, isOpen, setPreviewSlots]);

  // Handle mount/unmount with animation
  useEffect(() => {
    if (isOpen) {
      // Mount the component
      setShouldRender(true);
      // Use a small timeout to ensure the browser has painted the initial state
      const timer = setTimeout(() => {
        setShouldAnimate(true);
      }, 50);
      return () => clearTimeout(timer);
    } else {
      // Start exit animation
      setShouldAnimate(false);
      // Unmount after animation completes (900ms animation + 100ms buffer)
      const timer = setTimeout(() => {
        setShouldRender(false);
        setUserName(''); // Clear form data after exit animation
        setDuration(30); // Reset duration to default
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!shouldRender) return null;
  if (mode === 'booking' && !currentSlot) return null;

  const status = currentSlot?.status as string;
  const isAvailable = currentSlot?.status === 'available' || status === 'свободен';
  const maxDuration = mode === 'booking' && currentSlot ? getMaxDuration() : 0;
  const durationOptions = mode === 'booking' && currentSlot ? getDurationOptions() : [];
  const canBook = maxDuration > 0 && durationOptions.length > 0;
  const timeRange = currentSlot ? `${currentSlot.time} - ${getEndTime()}` : '';

  const handleBooking = async () => {
    if (!userName.trim()) {
      toast.error('Моля, въведете вашето име');
      return;
    }

    // Prevent booking at 18:00 or later (no available duration)
    const maxDuration = getMaxDuration();
    if (maxDuration <= 0) {
      toast.error('Не може да се прави резервация след 18:00 часа');
      return;
    }

    setIsBooking(true);
    try {
      // Use the slot's datetime field or construct from time
      const startTime = currentSlot.datetime || `${formatDateToAPI(currentDate)} ${currentSlot.time}:00`;
      const endTime = `${formatDateToAPI(currentDate)} ${getEndTime()}:00`;

      const response = await bookingAPI.createBooking({
        start_time: startTime,
        end_time: endTime,
        user_name: userName,
      });

      // Update all affected slot statuses locally
      // Now we get a single booking with duration and end_time
      const booking = response.data.booking;
      const numberOfSlots = Math.ceil(duration / 30);

      for (let i = 0; i < numberOfSlots; i++) {
        const slotIndex = currentSlot.hour + i;
        updateSlotStatus(slotIndex, 'reserved', {
          id: booking.id,
          user_name: userName,
        });
      }

      // Create Bulgarian message based on duration
      let message;
      if (duration === 30) {
        message = `Резервацията е успешна за ${currentSlot.time}`;
      } else {
        // Parse start time (format: "HH:MM")
        const [startHour, startMinute] = currentSlot.time.split(':').map(Number);
        const startTotalMinutes = startHour * 60 + startMinute;
        const endTotalMinutes = startTotalMinutes + duration;

        const endHour = Math.floor(endTotalMinutes / 60);
        const endMinutes = endTotalMinutes % 60;
        const endTime = `${endHour}:${endMinutes.toString().padStart(2, '0')}`;

        message = `Резервацията е успешна за ${currentSlot.time}-${endTime}`;
      }
      toast.success(message);
      setUserName('');
      setDuration(30);
      onClose();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Неуспешна резервация';
      toast.error(errorMessage);
    } finally {
      setIsBooking(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!currentSlot.bookingId) {
      toast.error('Няма резервация за анулиране');
      return;
    }

    setIsCanceling(true);
    try {
      const { slots } = useBookingStore.getState();
      const bookingId = currentSlot.bookingId;
      const userName = currentSlot.userName;

      // Find all slots that belong to this booking
      const bookingSlots: number[] = [];
      for (let i = 0; i < slots.length; i++) {
        if (slots[i]?.bookingId === bookingId && slots[i]?.userName === userName) {
          bookingSlots.push(i);
        }
      }

      // If this is a single-slot booking, just cancel it
      if (bookingSlots.length === 1) {
        await bookingAPI.cancelBooking(bookingId);
        updateSlotStatus(currentSlot.hour, 'available');
        toast.success('Периодът е анулиран успешно!');
        onClose();
        return;
      }

      // For multi-slot bookings, implement partial cancellation
      const currentSlotIndex = bookingSlots.indexOf(currentSlot.hour);

      // Delete the original booking
      await bookingAPI.cancelBooking(bookingId);

      // Clear all slots temporarily
      bookingSlots.forEach(slotIndex => {
        updateSlotStatus(slotIndex, 'available');
      });

      // Determine which slots to re-book (all except the canceled one)
      const slotsToRebook = bookingSlots.filter((_, index) => index !== currentSlotIndex);

      // Group consecutive slots into booking segments
      const segments: number[][] = [];
      let currentSegment: number[] = [];

      slotsToRebook.forEach((slotIndex, index) => {
        if (currentSegment.length === 0 || slotIndex === slotsToRebook[index - 1] + 1) {
          currentSegment.push(slotIndex);
        } else {
          segments.push(currentSegment);
          currentSegment = [slotIndex];
        }
      });
      if (currentSegment.length > 0) {
        segments.push(currentSegment);
      }

      // Create new bookings for each segment
      for (const segment of segments) {
        const firstSlot = slots[segment[0]];
        const lastSlot = slots[segment[segment.length - 1]];
        const startTime = firstSlot.datetime || `${formatDateToAPI(currentDate)} ${firstSlot.time}:00`;

        // Calculate end time from the last slot in the segment (add 30 minutes to last slot time)
        const [lastHour, lastMinute] = lastSlot.time.split(':').map(Number);
        const endTotalMinutes = lastHour * 60 + lastMinute + 30;
        const endHour = Math.floor(endTotalMinutes / 60);
        const endMinute = endTotalMinutes % 60;
        const endTime = `${formatDateToAPI(currentDate)} ${endHour.toString().padStart(2, '0')}:${endMinute.toString().padStart(2, '0')}:00`;

        try {
          const response = await bookingAPI.createBooking({
            start_time: startTime,
            end_time: endTime,
            user_name: userName!,
          });

          // Update the slots with the new booking ID
          const newBooking = response.data.booking;
          segment.forEach(slotIndex => {
            updateSlotStatus(slotIndex, 'reserved', {
              id: newBooking.id,
              user_name: userName!,
            });
          });
        } catch (error) {
          console.error('Failed to rebook segment:', error);
        }
      }

      toast.success('Периодът е анулиран успешно!');
      onClose();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Неуспешно анулиране на периода';
      toast.error(errorMessage);
    } finally {
      setIsCanceling(false);
    }
  };

  const handleCancelEntireMeeting = async () => {
    if (!currentSlot.userName) {
      toast.error('Няма информация за резервацията');
      return;
    }

    setIsCanceling(true);
    try {
      const { slots } = useBookingStore.getState();

      // Find all consecutive slots with the same user name
      const userName = currentSlot.userName;
      const slotsToCancel: number[] = [];

      // Find the start of the booking (go backwards from current slot)
      let startIndex = currentSlot.hour;
      while (startIndex > 0 && slots[startIndex - 1]?.userName === userName && (slots[startIndex - 1]?.status === 'reserved' || (slots[startIndex - 1]?.status as string) === 'резервиран')) {
        startIndex--;
      }

      // Find the end of the booking (go forwards from current slot)
      let endIndex = currentSlot.hour;
      while (endIndex < slots.length - 1 && slots[endIndex + 1]?.userName === userName && (slots[endIndex + 1]?.status === 'reserved' || (slots[endIndex + 1]?.status as string) === 'резервиран')) {
        endIndex++;
      }

      // Collect unique booking IDs to cancel (use Set to avoid duplicates)
      const bookingIdsSet = new Set<number>();
      for (let i = startIndex; i <= endIndex; i++) {
        if (slots[i]?.bookingId && slots[i]?.userName === userName) {
          bookingIdsSet.add(slots[i].bookingId!);
          slotsToCancel.push(i);
        }
      }

      const uniqueBookingIds = Array.from(bookingIdsSet);

      // Cancel all unique bookings
      await Promise.all(uniqueBookingIds.map(id => bookingAPI.cancelBooking(id)));

      // Update all slot statuses to available
      slotsToCancel.forEach(slotIndex => {
        updateSlotStatus(slotIndex, 'available');
      });

      const slotCount = endIndex - startIndex + 1;
      toast.success(`Цялата среща (${slotCount} ${slotCount === 1 ? 'период' : 'периода'}) е анулирана успешно!`);
      onClose();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Неуспешно анулиране на срещата';
      toast.error(errorMessage);
    } finally {
      setIsCanceling(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-slate-900/10 backdrop-blur-sm z-50 transition-opacity ${
          shouldAnimate ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        style={{
          transitionDuration: '600ms',
          transitionTimingFunction: 'ease-in-out'
        }}
        onClick={onClose}
      />

      {/* Sidebar panel */}
      <div
        className="fixed inset-y-0 right-0 w-full max-w-[340px] z-50"
        style={{
          transform: shouldAnimate ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 900ms cubic-bezier(0.16, 1, 0.3, 1)',
          willChange: 'transform'
        }}
      >
        <div className="h-full flex items-center justify-center px-6">
          <div className="relative flex flex-col justify-center rounded-[32px] bg-[#E8EDF2] shadow-[0_20px_60px_rgba(0,0,0,0.15)] overflow-y-auto w-full" style={{ minHeight: '600px', maxHeight: '90vh' }}>
            <div className="flex flex-col gap-8 p-8 text-center items-center">
              {mode === 'menu' ? (
                menuContent
              ) : (
                <>
                  <div className="space-y-1">
                    <p className="text-2xl font-semibold text-slate-800">{timeRange}</p>
                  </div>

              <div className="space-y-6 w-full max-w-[240px]">
                <div className="space-y-2 text-left">
                  <label className="text-xs text-slate-500">Descriptor:</label>
                  <div className="rounded-2xl bg-slate-200/40 px-4 py-4 text-sm text-slate-600 text-center">
                    {isAvailable ? 'Available slot' : 'Reserved slot'}
                  </div>
                </div>

                <div className="space-y-2 text-left">
                  <label className="text-xs text-slate-500">Вашето име:</label>
                  {isAvailable ? (
                    <input
                      id="userName"
                      type="text"
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      placeholder="Въведете име"
                      className="w-full rounded-2xl bg-white px-4 py-4 text-sm text-slate-700 placeholder:text-slate-400 text-center focus:outline-none focus:ring-0 border-0 disabled:opacity-50 transition-all"
                      disabled={isBooking}
                    />
                  ) : (
                    <div className="rounded-2xl bg-white px-4 py-4 text-sm text-slate-700 text-center">
                      {currentSlot.userName || 'Резервирано'}
                    </div>
                  )}
                </div>

                {isAvailable && (
                  <div className="space-y-2 text-left">
                    <label className="text-xs text-slate-500">End time:</label>
                    <Listbox value={duration} onChange={setDuration} disabled={isBooking}>
                      {({ open }) => {
                        if (open && buttonRef.current) {
                          const rect = buttonRef.current.getBoundingClientRect();
                          if (!buttonRect || rect.top !== buttonRect.top || rect.left !== buttonRect.left) {
                            setButtonRect(rect);
                          }
                        }

                        return (
                          <div className="relative">
                            <Listbox.Button
                              ref={buttonRef}
                              className="relative w-full cursor-pointer rounded-2xl bg-white py-4 pl-4 pr-10 text-center text-sm text-slate-700 transition focus:outline-none border-0 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <span className="block truncate">
                                {getDurationOptions().find(opt => opt.value === duration)?.label || getEndTime()}
                              </span>
                              <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400">
                                <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
                              </span>
                            </Listbox.Button>

                            {open && buttonRect && typeof window !== 'undefined' && createPortal(
                              <Transition
                                as={Fragment}
                                show={open}
                                leave="transition ease-in duration-100"
                                leaveFrom="opacity-100"
                                leaveTo="opacity-0"
                              >
                                <Listbox.Options
                                  className="fixed z-[9999] overflow-auto rounded-2xl bg-white py-1 text-sm shadow-lg focus:outline-none"
                                  style={{
                                    top: `${buttonRect.bottom + 8}px`,
                                    left: `${buttonRect.left}px`,
                                    width: `${buttonRect.width}px`,
                                    maxHeight: getDurationOptions().length > 5 ? '240px' : 'auto',
                                  }}
                                >
                                  {getDurationOptions().map((option) => (
                                    <Listbox.Option
                                      key={option.value}
                                      value={option.value}
                                      className={({ active }) =>
                                        `relative cursor-pointer select-none py-2.5 pl-10 pr-4 transition-colors ${
                                          active ? 'bg-slate-100 text-slate-900' : 'text-slate-700'
                                        }`
                                      }
                                    >
                                      {({ selected }) => (
                                        <>
                                          <span className={`block truncate text-sm ${selected ? 'font-semibold text-slate-900' : 'font-normal'}`}>
                                            {option.label}
                                          </span>
                                          {selected ? (
                                            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-900">
                                              <Check className="h-4 w-4" aria-hidden="true" />
                                            </span>
                                          ) : null}
                                        </>
                                      )}
                                    </Listbox.Option>
                                  ))}
                                </Listbox.Options>
                              </Transition>,
                              document.body
                            )}
                          </div>
                        );
                      }}
                    </Listbox>

                    {durationOptions.length === 0 && (
                      <p className="text-xs text-center text-amber-600">Не може да се прави резервация след 18:00 часа</p>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-col items-center gap-3 mt-auto pt-8 w-full max-w-[200px]">
                {isAvailable ? (
                  <>
                    <button
                      type="button"
                      onClick={handleBooking}
                      disabled={isBooking || !userName.trim() || !canBook}
                      className="w-full rounded-full px-6 py-4 text-base font-medium bg-[#5B9FED] text-white hover:bg-[#4A8FDC] disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-all"
                    >
                      {isBooking ? 'Потвърждаване...' : 'Потвърди'}
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="w-full rounded-full px-6 py-4 text-base font-medium bg-slate-300/70 text-slate-700 hover:bg-slate-300/90 transition-all"
                    >
                      Откажи
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleCancelBooking}
                      disabled={isCanceling}
                      className="w-full rounded-full px-6 py-4 text-base font-medium bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                      {isCanceling ? 'Анулиране...' : 'Анулиране на избрания период'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelEntireMeeting}
                      disabled={isCanceling}
                      className="w-full rounded-full px-6 py-4 text-base font-medium text-slate-600 hover:bg-slate-200/60 disabled:opacity-50 disabled:cursor-not-allowed bg-transparent transition-all"
                    >
                      {isCanceling ? 'Анулиране...' : 'Анулиране на цялата среща'}
                    </button>
                  </>
                )}
              </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
