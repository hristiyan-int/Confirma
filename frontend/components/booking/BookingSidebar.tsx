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
import { ChevronRight, Clock, ChevronDown, Check } from 'lucide-react';
import { Listbox, Transition } from '@headlessui/react';

interface BookingSidebarProps {
  isOpen: boolean;
  slot: TimeSlot | null;
  currentDate: Date;
  onClose: () => void;
}

export function BookingSidebar({ isOpen, slot, currentDate, onClose }: BookingSidebarProps) {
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
  const getDurationOptions = () => {
    const maxDuration = getMaxDuration();
    const options = [];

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

  if (!currentSlot || !shouldRender) return null;

  const isAvailable = currentSlot.status === 'available' || currentSlot.status === 'свободен';
  const maxDuration = getMaxDuration();
  const durationOptions = getDurationOptions();
  const canBook = maxDuration > 0 && durationOptions.length > 0;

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
      while (startIndex > 0 && slots[startIndex - 1]?.userName === userName && (slots[startIndex - 1]?.status === 'reserved' || slots[startIndex - 1]?.status === 'резервиран')) {
        startIndex--;
      }

      // Find the end of the booking (go forwards from current slot)
      let endIndex = currentSlot.hour;
      while (endIndex < slots.length - 1 && slots[endIndex + 1]?.userName === userName && (slots[endIndex + 1]?.status === 'reserved' || slots[endIndex + 1]?.status === 'резервиран')) {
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
        className={`fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 transition-opacity ${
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
        className="fixed inset-y-0 right-0 w-screen max-w-full sm:max-w-xl lg:max-w-2xl z-50"
        style={{
          transform: shouldAnimate ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 900ms cubic-bezier(0.16, 1, 0.3, 1)',
          willChange: 'transform'
        }}
      >
        <div className="h-full">
                  <div className={`flex h-full flex-col shadow-2xl relative overflow-hidden ${
                    isAvailable
                      ? 'bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700'
                      : 'bg-gradient-to-br from-rose-500 via-rose-600 to-pink-700'
                  }`}>
                    {/* Decorative circles */}
                    <div className="absolute top-0 right-0 w-64 sm:w-96 h-64 sm:h-96 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                    <div className="absolute bottom-0 left-0 w-64 sm:w-96 h-64 sm:h-96 bg-black/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto flex flex-col justify-center px-4 sm:px-6 md:px-8 py-4 sm:py-6 md:py-8 relative z-10 gap-3 sm:gap-4 md:gap-5">

                      {/* Mobile Close Button - Top Left */}
                      <button
                        onClick={onClose}
                        className="absolute top-4 left-4 sm:hidden p-2 bg-white/20 hover:bg-white/30 rounded-full transition-colors backdrop-blur-sm"
                        aria-label="Close sidebar"
                      >
                        <ChevronRight className="h-6 w-6 text-white" />
                      </button>

                      {/* Status Badge - Top */}
                      <div className="flex justify-center">
                        <div
                          className={`inline-flex items-center gap-2 rounded-xl font-normal text-xs sm:text-sm uppercase tracking-wide border-2 ${
                            isAvailable
                              ? 'bg-white text-emerald-700 border-emerald-400'
                              : 'bg-white text-rose-700 border-rose-400'
                          }`}
                          style={{ padding: '0.4rem 1rem' }}
                        >
                          <div className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${
                            isAvailable ? 'bg-emerald-500' : 'bg-rose-500'
                          }`} />
                          {isAvailable ? 'Свободен' : 'Резервиран'}
                        </div>
                      </div>

                      {/* Date - Calendar Widget Style */}
                      <div className="w-full flex justify-center">
                        <div className="bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl shadow-xl max-w-xs w-full overflow-hidden">
                          {/* Colored Header Bar */}
                          <div className={`px-3 sm:px-4 py-1.5 sm:py-2 ${
                            isAvailable
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                              : 'bg-gradient-to-r from-rose-500 to-pink-500'
                          }`}>
                            <div className="text-center">
                              <div className="text-xs font-bold text-white/90 uppercase tracking-wide">
                                {format(currentDate, 'MMMM yyyy', { locale: bg })}
                              </div>
                            </div>
                          </div>

                          {/* Main Content */}
                          <div className="px-4 sm:px-6 py-3 sm:py-4">
                            <div className="text-center space-y-1">
                              <div className="text-3xl sm:text-4xl font-black text-gray-900 leading-none">
                                {format(currentDate, 'dd')}
                              </div>
                              <div className="text-sm sm:text-base font-bold text-gray-600 uppercase tracking-wide">
                                {format(currentDate, 'EEEE', { locale: bg })}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Time Range */}
                      <div className="w-full">
                        <div className="text-center space-y-3 sm:space-y-4">
                          <div className="text-xs font-bold text-white/60 uppercase tracking-wide">Часови Интервал</div>

                          <div className="flex flex-col items-center gap-2 sm:gap-3">
                            <div className="flex items-center gap-3 sm:gap-4">
                              <div className="text-sm sm:text-base font-semibold text-white/60 uppercase">от</div>
                              <div className="text-4xl sm:text-5xl md:text-6xl font-black text-white tracking-tight drop-shadow-2xl">
                                {currentSlot.time}
                              </div>
                            </div>

                            <div className="flex items-center gap-3 sm:gap-4">
                              <div className="text-sm sm:text-base font-semibold text-white/60 uppercase">до</div>
                              <div className="text-4xl sm:text-5xl md:text-6xl font-black text-white tracking-tight drop-shadow-2xl ml-3 sm:ml-4">
                                {getEndTime()}
                              </div>
                            </div>
                          </div>

                          <div className="text-sm sm:text-base font-medium text-white/70">
                            {duration < 60 ? `${duration} минути` : `${duration / 60} ${duration / 60 === 1 ? 'час' : 'часа'}`} сесия
                          </div>
                        </div>
                      </div>

                      {/* Duration Selector - Only show for available slots */}
                      {isAvailable && (
                        <div className="w-full flex justify-center">
                          <div className="bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl px-4 sm:px-6 py-4 sm:py-5 shadow-xl max-w-xs sm:max-w-sm w-full">
                            <div className="space-y-3">
                              <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-gray-600 uppercase tracking-wide">
                                <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                <span>Крайно време</span>
                              </div>

                              <Listbox value={duration} onChange={setDuration} disabled={isBooking}>
                                {({ open }) => {
                                  // Update button position when dropdown opens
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
                                        className="relative w-full cursor-pointer rounded-lg bg-white py-2.5 pl-3 pr-10 text-left border-2 border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                      >
                                        <span className="block truncate text-base sm:text-lg font-semibold text-gray-900">
                                          {getDurationOptions().find(opt => opt.value === duration)?.label || getEndTime()}
                                        </span>
                                        <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2.5">
                                          <ChevronDown className={`h-4 w-4 sm:h-5 sm:w-5 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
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
                                            className="fixed z-[9999] overflow-auto rounded-xl bg-white py-1 text-base shadow-2xl ring-1 ring-black ring-opacity-5 focus:outline-none"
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
                                                  `relative cursor-pointer select-none py-3 pl-10 pr-4 transition-colors ${
                                                    active ? 'bg-emerald-100 text-emerald-900' : 'text-gray-900'
                                                  }`
                                                }
                                              >
                                                {({ selected }) => (
                                                  <>
                                                    <span className={`block truncate text-base ${selected ? 'font-bold' : 'font-semibold'}`}>
                                                      {option.label}
                                                    </span>
                                                    {selected ? (
                                                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-emerald-600">
                                                        <Check className="h-5 w-5" aria-hidden="true" />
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

                              {/* Warning when no duration options available (18:00) */}
                              {durationOptions.length === 0 && (
                                <div className="mt-3 p-2 bg-amber-50 border border-amber-200 rounded-lg">
                                  <p className="text-xs sm:text-sm text-amber-800 text-center font-medium">
                                    Не може да се прави резервация след 18:00 часа
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* User Info / Input Section */}
                      <div className="w-full flex justify-center">
                        {/* Reserved User Info */}
                        {!isAvailable && currentSlot.userName && (
                          <div className="bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl px-4 sm:px-6 py-4 sm:py-5 shadow-xl max-w-xs sm:max-w-sm w-full">
                            <div className="text-center space-y-1.5 sm:space-y-2">
                              <div className="text-xs font-bold text-gray-400 uppercase tracking-wide">Резервирано от</div>
                              <div className="text-xl sm:text-2xl font-bold text-gray-900 break-words">
                                {currentSlot.userName}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Name Input for Available */}
                        {isAvailable && (
                          <div className="bg-white/95 backdrop-blur-sm rounded-xl sm:rounded-2xl px-4 sm:px-6 py-5 sm:py-6 shadow-xl max-w-xs sm:max-w-sm w-full">
                            <div className="px-2">
                              <input
                                id="userName"
                                type="text"
                                value={userName}
                                onChange={(e) => setUserName(e.target.value)}
                                placeholder="Вашето Име"
                                className="block w-full px-2 text-xl sm:text-2xl font-semibold text-gray-900 placeholder:text-gray-400 outline-none focus:outline-none focus:ring-0 ring-0 text-center border-0 bg-transparent"
                                style={{ outline: 'none', boxShadow: 'none', height: '40px', lineHeight: '40px' }}
                                disabled={isBooking}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="w-full flex justify-center">
                        {isAvailable ? (
                          <button
                            type="button"
                            onClick={handleBooking}
                            disabled={isBooking || !userName.trim() || !canBook}
                            className="w-full max-w-xs sm:max-w-sm px-6 sm:px-8 py-3 sm:py-4 rounded-lg sm:rounded-xl font-bold text-lg sm:text-xl tracking-wide bg-white text-emerald-600 hover:bg-emerald-50 hover:scale-105 active:scale-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 shadow-xl hover:shadow-emerald-500/50 border-3 border-emerald-600/20"
                            style={{ fontFamily: 'var(--font-inter)' }}
                          >
                            {isBooking ? 'Потвърждаване...' : 'Потвърди'}
                          </button>
                        ) : (
                          <div className="w-full max-w-md flex flex-col gap-2 sm:gap-3">
                            <button
                              type="button"
                              onClick={handleCancelBooking}
                              disabled={isCanceling}
                              className="w-full px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg sm:rounded-xl font-semibold text-base sm:text-lg tracking-wide bg-white text-rose-600 hover:bg-rose-50 hover:scale-105 active:scale-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 shadow-lg hover:shadow-rose-500/50 border-2 border-rose-600/20"
                              style={{ fontFamily: 'var(--font-inter)' }}
                            >
                              {isCanceling ? 'Анулиране...' : 'Анулиране на избрания период'}
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelEntireMeeting}
                              disabled={isCanceling}
                              className="w-full px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg sm:rounded-xl font-semibold text-base sm:text-lg tracking-wide bg-white text-rose-700 hover:bg-rose-100 hover:scale-105 active:scale-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 shadow-lg hover:shadow-rose-500/50 border-2 border-rose-700/30"
                              style={{ fontFamily: 'var(--font-inter)' }}
                            >
                              {isCanceling ? 'Анулиране...' : 'Анулиране на цялата среща'}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
        </div>
      </div>
    </>
  );
}
