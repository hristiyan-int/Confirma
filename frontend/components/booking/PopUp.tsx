'use client';

import { useState, useEffect, Fragment, useRef } from 'react';
import { createPortal } from 'react-dom';
import { TimeSlot } from '@/types';
import { formatDateToAPI } from '@/lib/utils';
import { bookingAPI } from '@/lib/api';
import { useBookingStore } from '@/store/bookingStore';
import toast from 'react-hot-toast';
import { ChevronDown, CheckCircle, Lock, Check, X, Trash2 } from 'lucide-react';
import { Listbox, Transition } from '@headlessui/react';

interface PopUpProps {
  isOpen: boolean;
  slot?: TimeSlot | null;
  currentDate: Date;
  onClose: () => void;
  mode?: 'booking' | 'menu';
  menuContent?: React.ReactNode;
}

export function PopUp({ isOpen, slot = null, currentDate, onClose, mode = 'booking', menuContent }: PopUpProps) {
  // Get anchor rect from store for popup positioning
  const anchorRect = useBookingStore((state) => state.anchorRect);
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

  // Get available end time options based on start time (only show options where all intermediate slots are available)
  const getDurationOptions = (): { value: number; label: string }[] => {
    const maxDuration = getMaxDuration();
    const options: { value: number; label: string }[] = [];
    const { slots } = useBookingStore.getState();

    if (!currentSlot) return options;

    const [startHours, startMinutes] = currentSlot.time.split(':').map(Number);

    // Generate options in 30-minute intervals, showing end times
    for (let minutes = 30; minutes <= maxDuration; minutes += 30) {
      // Check if all intermediate slots are available
      const numberOfSlotsNeeded = minutes / 30;
      let allSlotsAvailable = true;

      for (let i = 0; i < numberOfSlotsNeeded; i++) {
        const slotIndex = currentSlot.hour + i;
        const slot = slots[slotIndex];

        if (!slot) {
          allSlotsAvailable = false;
          break;
        }

        const status = slot.status as string;
        const isAvailable = slot.status === 'available' || status === 'свободен';

        if (!isAvailable) {
          allSlotsAvailable = false;
          break;
        }
      }

      // Only add option if all slots are available
      if (allSlotsAvailable) {
        const totalMinutes = startHours * 60 + startMinutes + minutes;
        const endHours = Math.floor(totalMinutes / 60);
        const endMinutes = totalMinutes % 60;
        const endTime = `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;

        options.push({
          value: minutes,
          label: endTime
        });
      } else {
        // Stop generating options once we hit an unavailable slot
        // This prevents showing gaps (e.g., if 9:30 is booked, don't show 10:00)
        break;
      }
    }

    return options;
  };

  // Store slot data locally so it persists during exit animation
  useEffect(() => {
    if (slot) {
      setCurrentSlot(slot);
      // Duration will be adjusted by the next useEffect based on availability
    }
  }, [slot]);

  // Adjust duration when slot changes to ensure it's valid based on actual availability
  useEffect(() => {
    if (currentSlot) {
      const availableOptions = getDurationOptions();

      // Check if current duration is still a valid option
      const isCurrentDurationValid = availableOptions.some(opt => opt.value === duration);

      if (!isCurrentDurationValid && availableOptions.length > 0) {
        // Select the closest available duration or default to first option
        const closestOption = availableOptions.reduce((prev, curr) =>
          Math.abs(curr.value - duration) < Math.abs(prev.value - duration) ? curr : prev
        );
        setDuration(closestOption.value);
      } else if (availableOptions.length === 0) {
        // No options available, reset to minimum
        setDuration(30);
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

  // For merged/multi-slot reservations from V2, use the pre-calculated end time
  const mergedEndTime = (currentSlot as any)?.mergedEndTime;
  const isV2MergedSlot = !!mergedEndTime;
  const timeRange = currentSlot
    ? `${currentSlot.time} - ${mergedEndTime || getEndTime()}`
    : '';

  const handleBooking = async () => {
    if (!userName.trim()) {
      toast.error('Моля, въведете вашето име');
      return;
    }

    // Validate name length (min 2 characters)
    if (userName.trim().length < 2) {
      toast.error('Името трябва да бъде поне 2 символа');
      return;
    }

    // Validate name characters (letters, spaces, hyphens only - Unicode support)
    const nameRegex = /^[\p{L}\s\-]+$/u;
    if (!nameRegex.test(userName.trim())) {
      toast.error('Името може да съдържа само букви, интервали и тирета');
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
        className={`fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-50 transition-opacity ${
          shouldAnimate ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        style={{
          transitionDuration: '400ms',
          transitionTimingFunction: 'ease-out'
        }}
        onClick={onClose}
      />

      {/* Popup panel */}
      <div
        className={`fixed z-50 flex items-center justify-center ${!shouldAnimate ? 'pointer-events-none' : ''}`}
        style={{
          top: anchorRect ? `${anchorRect.top + anchorRect.height / 2}px` : '50%',
          left: anchorRect ? `${anchorRect.left + anchorRect.width / 2}px` : '50%',
          transform: shouldAnimate
            ? 'translate(-50%, -50%) scale(1)'
            : 'translate(-50%, -50%) scale(0.9)',
          opacity: shouldAnimate ? 1 : 0,
          transition: 'all 400ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          willChange: 'transform, opacity'
        }}
      >
        <div className={`relative flex flex-col justify-center rounded-[24px] md:rounded-[32px] xl:rounded-[36px] bg-[#E8EDF2] shadow-[0_25px_80px_rgba(0,0,0,0.25)] overflow-y-auto ${mode === 'menu' ? 'w-[340px] sm:w-[400px] md:w-[480px] xl:w-[560px] 2xl:w-[640px] min-h-[440px] sm:min-h-[480px] md:min-h-[520px] xl:min-h-[580px] 2xl:min-h-[640px]' : 'w-[300px] sm:w-[360px] md:w-[420px] xl:w-[500px] 2xl:w-[580px] min-h-[380px] sm:min-h-[400px] md:min-h-[430px] xl:min-h-[500px] 2xl:min-h-[560px]'}`} style={{ maxHeight: '85vh' }}>
          <div className="flex flex-col gap-4 sm:gap-5 md:gap-6 xl:gap-8 2xl:gap-10 p-5 sm:p-6 md:p-8 xl:p-10 2xl:p-12 text-center items-center">
              {mode === 'menu' ? (
                menuContent
              ) : (
                <>
                  {/* Top section: Time + Status inline */}
                  <div className="flex items-center justify-center gap-2 sm:gap-2.5 md:gap-3 xl:gap-4 w-full">
                    <p className="text-xl sm:text-2xl md:text-3xl xl:text-4xl 2xl:text-5xl font-bold text-[#2d5a87] tracking-tight">{timeRange}</p>
                    <div className={`flex items-center gap-0.5 sm:gap-1 rounded-full !px-1.5 sm:!px-2 md:!px-2 xl:!px-3 2xl:!px-4 !py-0.5 sm:!py-1 md:!py-1 xl:!py-1.5 2xl:!py-2 text-[10px] sm:text-xs md:text-xs xl:text-sm 2xl:text-base font-semibold ${
                      isAvailable
                        ? 'bg-green-500/20 text-green-700'
                        : 'bg-red-500/20 text-red-700'
                    }`}>
                      {isAvailable ? <CheckCircle className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3 md:h-3 xl:w-3.5 xl:h-3.5 2xl:w-4 2xl:h-4" /> : <Lock className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3 md:h-3 xl:w-3.5 xl:h-3.5 2xl:w-4 2xl:h-4" />}
                      {isAvailable ? 'Свободен' : 'Резервиран'}
                    </div>
                  </div>

              <div className="w-full max-w-[220px] sm:max-w-[250px] md:max-w-[280px] xl:max-w-[340px] 2xl:max-w-[400px] mt-6 sm:mt-7 md:mt-8 xl:mt-10 2xl:mt-12">
                {/* Organizer/Name section */}
                <div>
                  <label className="text-xs sm:text-xs md:text-sm xl:text-base 2xl:text-lg text-[#5a7fa0] mb-1.5 sm:mb-2 md:mb-2 xl:mb-3 2xl:mb-4 block text-left">
                    {isAvailable ? 'Вашето име' : 'Организатор'}
                  </label>
                  {isAvailable ? (
                    <input
                      id="userName"
                      type="text"
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      placeholder="Въведете име"
                      className="w-full rounded-xl sm:rounded-2xl md:rounded-2xl xl:rounded-3xl bg-white px-3 sm:px-4 md:px-4 xl:px-5 2xl:px-6 !py-1 sm:!py-1.5 md:!py-1.5 xl:!py-2 2xl:!py-3 text-sm sm:text-sm md:text-base xl:text-lg 2xl:text-xl text-[#2d5a87] placeholder:text-[#94a3b8] text-center focus:outline-none focus:ring-2 focus:ring-blue-400/50 border border-slate-200 disabled:opacity-50 transition-all shadow-sm"
                      disabled={isBooking}
                    />
                  ) : (
                    <div className="rounded-xl sm:rounded-2xl md:rounded-2xl xl:rounded-3xl bg-white px-3 sm:px-4 md:px-4 xl:px-5 2xl:px-6 !py-1 sm:!py-1.5 md:!py-1.5 xl:!py-2 2xl:!py-3 border border-slate-200 shadow-sm text-center">
                      <span className="text-sm sm:text-sm md:text-base xl:text-lg 2xl:text-xl text-[#2d5a87]">
                        {currentSlot?.userName || 'Резервирано'}
                      </span>
                    </div>
                  )}
                </div>

                {isAvailable && (
                  <div className="mt-6 sm:mt-7 md:mt-8 xl:mt-10 2xl:mt-12 text-left">
                    <label className="text-xs sm:text-xs md:text-sm xl:text-base 2xl:text-lg text-[#5a7fa0] mb-1.5 sm:mb-2 md:mb-2 xl:mb-3 2xl:mb-4 !mt-2 block">Крайно време</label>
                    <Listbox value={duration} onChange={setDuration} disabled={isBooking}>
                      {({ open }) => {
                        // Update button rect when dropdown opens - use requestAnimationFrame to avoid setState during render
                        if (open && buttonRef.current && typeof window !== 'undefined') {
                          requestAnimationFrame(() => {
                            if (buttonRef.current) {
                              const rect = buttonRef.current.getBoundingClientRect();
                              setButtonRect(rect);
                            }
                          });
                        }

                        return (
                          <div className="relative">
                            <Listbox.Button
                              ref={buttonRef}
                              className="relative w-full cursor-pointer rounded-xl sm:rounded-2xl md:rounded-2xl xl:rounded-3xl bg-white !py-1 sm:!py-1.5 md:!py-1.5 xl:!py-2 2xl:!py-3 pl-4 sm:pl-5 md:pl-5 xl:pl-6 pr-10 sm:pr-12 md:pr-12 xl:pr-14 text-center text-sm sm:text-sm md:text-base xl:text-lg 2xl:text-xl text-[#2d5a87] transition focus:outline-none focus:ring-2 focus:ring-blue-400/50 border border-slate-200 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:border-slate-300"
                            >
                              <span className="block truncate font-medium">
                                {getDurationOptions().find(opt => opt.value === duration)?.label || getEndTime()}
                              </span>
                              <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 sm:pr-4 md:pr-4 xl:pr-5 text-[#5a7fa0]">
                                <ChevronDown className={`h-4 w-4 sm:h-5 sm:w-5 md:h-5 md:w-5 xl:h-6 xl:w-6 2xl:h-7 2xl:w-7 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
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
                                  className="fixed z-[9999] rounded-xl sm:rounded-2xl md:rounded-2xl xl:rounded-3xl bg-white text-sm sm:text-sm md:text-base xl:text-lg 2xl:text-xl shadow-xl border border-slate-200 focus:outline-none py-1 !max-h-[100px] sm:!max-h-[115px] md:!max-h-[130px] xl:!max-h-[160px] 2xl:!max-h-[200px] !overflow-y-auto"
                                  style={{
                                    top: `${buttonRect.bottom + 8}px`,
                                    left: `${buttonRect.left}px`,
                                    width: `${buttonRect.width}px`,
                                  }}
                                >
                                  {getDurationOptions().map((option) => (
                                    <Listbox.Option
                                      key={option.value}
                                      value={option.value}
                                      className={({ active }) =>
                                        `relative cursor-pointer select-none py-2 sm:py-2.5 md:py-3 xl:py-4 2xl:py-5 px-3 sm:px-4 md:px-4 xl:px-5 text-center transition-colors ${
                                          active ? 'bg-blue-50 text-blue-900' : 'text-[#4a7099]'
                                        }`
                                      }
                                    >
                                      {({ selected }) => (
                                        <span className={`block truncate text-sm sm:text-sm md:text-base xl:text-lg 2xl:text-xl ${selected ? 'font-semibold text-blue-900' : 'font-normal'}`}>
                                          {option.label}
                                        </span>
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
                      <p className="text-xs sm:text-xs md:text-sm xl:text-base 2xl:text-lg text-center text-amber-600 font-medium">Не може да се прави резервация след 18:00 часа</p>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-auto pt-6 sm:pt-7 md:pt-8 xl:pt-10 2xl:pt-12 w-full max-w-[220px] sm:max-w-[250px] md:max-w-[280px] xl:max-w-[340px] 2xl:max-w-[400px]">
                {isAvailable ? (
                  <button
                    type="button"
                    onClick={handleBooking}
                    disabled={isBooking || !userName.trim() || !canBook}
                    className="w-full rounded-xl sm:rounded-2xl md:rounded-2xl xl:rounded-3xl px-4 sm:px-5 md:px-6 xl:px-8 !py-1 sm:!py-1.5 md:!py-1.5 xl:!py-2 2xl:!py-3 text-sm sm:text-sm md:text-base xl:text-lg 2xl:text-xl font-semibold bg-[#5B9FED] text-white hover:bg-[#4A8FDC] disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/25 transition-all hover:shadow-xl hover:shadow-blue-500/30 flex items-center justify-center gap-1.5 sm:gap-2 md:gap-2 xl:gap-2.5"
                  >
                    <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-4 md:h-4 xl:w-5 xl:h-5 2xl:w-6 2xl:h-6" />
                    {isBooking ? 'Потвърждаване...' : 'Потвърди'}
                  </button>
                ) : (
                  <div className="flex flex-col gap-2 sm:gap-2.5 md:gap-3 xl:gap-4">
                    {/* Hide single period cancel for V2 merged slots */}
                    {!isV2MergedSlot && (
                      <button
                        type="button"
                        onClick={handleCancelBooking}
                        disabled={isCanceling}
                        className="w-full rounded-xl sm:rounded-2xl md:rounded-2xl xl:rounded-3xl px-4 sm:px-5 md:px-6 xl:px-8 !py-1.5 sm:!py-1.5 md:!py-2 xl:!py-2.5 2xl:!py-3 text-xs sm:text-xs md:text-sm xl:text-base 2xl:text-lg font-semibold bg-white text-red-400 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all border border-slate-200 shadow-sm flex items-center justify-center gap-1.5 sm:gap-2 md:gap-2 xl:gap-2.5"
                      >
                        <X className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-4 md:h-4 xl:w-5 xl:h-5 2xl:w-6 2xl:h-6" />
                        {isCanceling ? 'Анулиране...' : 'Анулирай период'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleCancelEntireMeeting}
                      disabled={isCanceling}
                      className="w-full rounded-xl sm:rounded-2xl md:rounded-2xl xl:rounded-3xl px-4 sm:px-5 md:px-6 xl:px-8 !py-1.5 sm:!py-1.5 md:!py-2 xl:!py-2.5 2xl:!py-3 text-xs sm:text-xs md:text-sm xl:text-base 2xl:text-lg font-semibold bg-red-400 text-white hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm flex items-center justify-center gap-1.5 sm:gap-2 md:gap-2 xl:gap-2.5"
                    >
                      <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-4 md:h-4 xl:w-5 xl:h-5 2xl:w-6 2xl:h-6" />
                      {isCanceling ? 'Анулиране...' : 'Анулирай среща'}
                    </button>
                  </div>
                )}
              </div>
                </>
              )}
            </div>
          </div>
        </div>
    </>
  );
}
