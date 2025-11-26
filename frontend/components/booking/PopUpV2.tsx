'use client';

import { useState, useEffect, Fragment, useRef, KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { TimeSlot } from '@/types';
import { formatDateToAPI } from '@/lib/utils';
import {
  addEmailToList,
  removeEmailFromList,
  parseEmailInput,
  canAddMoreEmails,
  MAX_INVITEE_EMAILS
} from '@/lib/email';
import { bookingAPI } from '@/lib/api';
import { useBookingStore } from '@/store/bookingStore';
import toast from 'react-hot-toast';
import { ChevronDown, CheckCircle, Lock, Check, X, Trash2, AlertCircle } from 'lucide-react';
import { Listbox, Transition } from '@headlessui/react';

interface PopUpV2Props {
  isOpen: boolean;
  slot?: TimeSlot | null;
  currentDate: Date;
  onClose: () => void;
  mode?: 'booking' | 'menu';
  menuContent?: React.ReactNode;
}

export function PopUpV2({ isOpen, slot = null, currentDate, onClose, mode = 'booking', menuContent }: PopUpV2Props) {
  // Get anchor rect from store for popup positioning
  const anchorRect = useBookingStore((state) => state.anchorRect);
  const [userName, setUserName] = useState('');
  const [duration, setDuration] = useState(30);
  const [isBooking, setIsBooking] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [shouldAnimate, setShouldAnimate] = useState(false);
  const [currentSlot, setCurrentSlot] = useState<TimeSlot | null>(slot);
  const { updateSlotStatus, setPreviewSlots } = useBookingStore();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [buttonRect, setButtonRect] = useState<DOMRect | null>(null);

  // Email state
  const [inviteeEmails, setInviteeEmails] = useState<string[]>([]);
  const [emailInput, setEmailInput] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);

  // Calculate maximum available duration until 18:00
  const getMaxDuration = () => {
    if (!currentSlot) return 30;
    const [hours, minutes] = currentSlot.time.split(':').map(Number);
    const currentMinutes = hours * 60 + minutes;
    const endOfDayMinutes = 18 * 60;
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

  // Get available end time options
  const getDurationOptions = (): { value: number; label: string }[] => {
    const maxDuration = getMaxDuration();
    const options: { value: number; label: string }[] = [];
    const { slots } = useBookingStore.getState();

    if (!currentSlot) return options;

    const [startHours, startMinutes] = currentSlot.time.split(':').map(Number);

    for (let minutes = 30; minutes <= maxDuration; minutes += 30) {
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
        break;
      }
    }

    return options;
  };

  // Handle adding email
  const handleAddEmail = () => {
    if (!emailInput.trim()) return;

    // Check if we can add more emails
    if (!canAddMoreEmails(inviteeEmails.length)) {
      setEmailError(`Максимум ${MAX_INVITEE_EMAILS} имейла`);
      return;
    }

    // Try to parse multiple emails from input
    const parsedEmails = parseEmailInput(emailInput);

    if (parsedEmails.length === 0) {
      setEmailError('Моля, въведете валиден имейл');
      return;
    }

    let currentEmails = [...inviteeEmails];
    let hasError = false;
    let lastError = '';

    for (const email of parsedEmails) {
      if (!canAddMoreEmails(currentEmails.length)) {
        lastError = `Максимум ${MAX_INVITEE_EMAILS} имейла`;
        hasError = true;
        break;
      }

      const result = addEmailToList(email, currentEmails);
      if (result.success) {
        currentEmails = result.emails;
      } else {
        lastError = result.error || 'Невалиден имейл';
        hasError = true;
      }
    }

    setInviteeEmails(currentEmails);

    if (hasError && currentEmails.length === inviteeEmails.length) {
      // No emails were added
      setEmailError(lastError);
    } else {
      setEmailInput('');
      setEmailError(null);
    }
  };

  // Handle email input key press
  const handleEmailKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddEmail();
    } else if (e.key === 'Backspace' && !emailInput && inviteeEmails.length > 0) {
      // Remove last email when backspace is pressed on empty input
      setInviteeEmails(removeEmailFromList(inviteeEmails.length - 1, inviteeEmails));
    }
  };

  // Handle removing email
  const handleRemoveEmail = (index: number) => {
    setInviteeEmails(removeEmailFromList(index, inviteeEmails));
    setEmailError(null);
  };

  // Validate email on input change
  const handleEmailInputChange = (value: string) => {
    setEmailInput(value);

    // Clear error when user starts typing
    if (emailError) {
      setEmailError(null);
    }
  };

  // Store slot data locally
  useEffect(() => {
    if (slot) {
      setCurrentSlot(slot);
    }
  }, [slot]);

  // Adjust duration when slot changes
  useEffect(() => {
    if (currentSlot) {
      const availableOptions = getDurationOptions();
      const isCurrentDurationValid = availableOptions.some(opt => opt.value === duration);

      if (!isCurrentDurationValid && availableOptions.length > 0) {
        const closestOption = availableOptions.reduce((prev, curr) =>
          Math.abs(curr.value - duration) < Math.abs(prev.value - duration) ? curr : prev
        );
        setDuration(closestOption.value);
      } else if (availableOptions.length === 0) {
        setDuration(30);
      }
    }
  }, [currentSlot]);

  // Update preview slots
  useEffect(() => {
    if (currentSlot && isOpen) {
      const numberOfSlots = duration / 30;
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
      setShouldRender(true);
      const timer = setTimeout(() => {
        setShouldAnimate(true);
      }, 50);
      return () => clearTimeout(timer);
    } else {
      setShouldAnimate(false);
      const timer = setTimeout(() => {
        setShouldRender(false);
        setUserName('');
        setDuration(30);
        setInviteeEmails([]);
        setEmailInput('');
        setEmailError(null);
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

    if (userName.trim().length < 2) {
      toast.error('Името трябва да бъде поне 2 символа');
      return;
    }

    const nameRegex = /^[\p{L}\s\-]+$/u;
    if (!nameRegex.test(userName.trim())) {
      toast.error('Името може да съдържа само букви, интервали и тирета');
      return;
    }

    const maxDuration = getMaxDuration();
    if (maxDuration <= 0) {
      toast.error('Не може да се прави резервация след 18:00 часа');
      return;
    }

    // Validate emails if any are provided
    if (emailInput.trim()) {
      // Try to add the current input first
      handleAddEmail();
    }

    setIsBooking(true);
    try {
      const startTime = currentSlot.datetime || `${formatDateToAPI(currentDate)} ${currentSlot.time}:00`;
      const endTime = `${formatDateToAPI(currentDate)} ${getEndTime()}:00`;

      const response = await bookingAPI.createBooking({
        start_time: startTime,
        end_time: endTime,
        user_name: userName,
        invitee_emails: inviteeEmails.length > 0 ? inviteeEmails : undefined,
      });

      const booking = response.data.booking;
      const numberOfSlots = Math.ceil(duration / 30);

      for (let i = 0; i < numberOfSlots; i++) {
        const slotIndex = currentSlot.hour + i;
        updateSlotStatus(slotIndex, 'reserved', {
          id: booking.id,
          user_name: userName,
        });
      }

      let message;
      if (duration === 30) {
        message = `Резервацията е успешна за ${currentSlot.time}`;
      } else {
        const [startHour, startMinute] = currentSlot.time.split(':').map(Number);
        const startTotalMinutes = startHour * 60 + startMinute;
        const endTotalMinutes = startTotalMinutes + duration;

        const endHour = Math.floor(endTotalMinutes / 60);
        const endMinutes = endTotalMinutes % 60;
        const endTimeStr = `${endHour}:${endMinutes.toString().padStart(2, '0')}`;

        message = `Резервацията е успешна за ${currentSlot.time}-${endTimeStr}`;
      }

      // Show invitation results from API response
      const invitations = response.data.invitations;
      if (invitations) {
        if (invitations.sent > 0 && invitations.failed === 0) {
          message += ` (${invitations.sent} ${invitations.sent === 1 ? 'покана изпратена' : 'покани изпратени'})`;
        } else if (invitations.sent > 0 && invitations.failed > 0) {
          message += ` (${invitations.sent} изпратени, ${invitations.failed} неуспешни)`;
        } else if (invitations.failed > 0) {
          toast.error(`Неуспешно изпращане на ${invitations.failed} покани`);
        }
      }

      toast.success(message);
      setUserName('');
      setDuration(30);
      setInviteeEmails([]);
      setEmailInput('');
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

      const bookingSlots: number[] = [];
      for (let i = 0; i < slots.length; i++) {
        if (slots[i]?.bookingId === bookingId && slots[i]?.userName === userName) {
          bookingSlots.push(i);
        }
      }

      if (bookingSlots.length === 1) {
        await bookingAPI.cancelBooking(bookingId);
        updateSlotStatus(currentSlot.hour, 'available');
        toast.success('Периодът е анулиран успешно!');
        onClose();
        return;
      }

      const currentSlotIndex = bookingSlots.indexOf(currentSlot.hour);

      await bookingAPI.cancelBooking(bookingId);

      bookingSlots.forEach(slotIndex => {
        updateSlotStatus(slotIndex, 'available');
      });

      const slotsToRebook = bookingSlots.filter((_, index) => index !== currentSlotIndex);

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

      for (const segment of segments) {
        const firstSlot = slots[segment[0]];
        const lastSlot = slots[segment[segment.length - 1]];
        const startTime = firstSlot.datetime || `${formatDateToAPI(currentDate)} ${firstSlot.time}:00`;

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
    if (!currentSlot.bookingId) {
      toast.error('Няма информация за резервацията');
      return;
    }

    setIsCanceling(true);
    try {
      const { slots } = useBookingStore.getState();
      const bookingId = currentSlot.bookingId;

      // Find all slots that belong to THIS specific booking (same bookingId)
      const slotsToCancel: number[] = [];
      for (let i = 0; i < slots.length; i++) {
        if (slots[i]?.bookingId === bookingId) {
          slotsToCancel.push(i);
        }
      }

      // Cancel only this one booking
      await bookingAPI.cancelBooking(bookingId);

      // Update UI for all affected slots
      slotsToCancel.forEach(slotIndex => {
        updateSlotStatus(slotIndex, 'available');
      });

      const slotCount = slotsToCancel.length;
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
        <div className={`relative flex flex-col justify-center rounded-[24px] md:rounded-[32px] xl:rounded-[36px] bg-[#E8EDF2] shadow-[0_25px_80px_rgba(0,0,0,0.25)] overflow-y-auto ${mode === 'menu' ? 'w-[340px] sm:w-[400px] md:w-[480px] xl:w-[560px] 2xl:w-[640px] min-h-[440px] sm:min-h-[480px] md:min-h-[520px] xl:min-h-[580px] 2xl:min-h-[640px]' : 'w-[320px] sm:w-[380px] md:w-[440px] xl:w-[520px] 2xl:w-[600px] min-h-[480px] sm:min-h-[520px] md:min-h-[560px] xl:min-h-[620px] 2xl:min-h-[680px]'}`} style={{ maxHeight: '90vh' }}>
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

              <div className="w-full max-w-[240px] sm:max-w-[270px] md:max-w-[300px] xl:max-w-[360px] 2xl:max-w-[420px] mt-4 sm:mt-5 md:mt-6 xl:mt-8 2xl:mt-10">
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

                {/* Invitee emails display - only show for reserved slots */}
                {!isAvailable && currentSlot?.inviteeEmails && currentSlot.inviteeEmails.length > 0 && (
                  <div className="mt-4 sm:mt-5 md:mt-6 xl:mt-7 2xl:mt-8 text-left">
                    <label className="text-xs sm:text-xs md:text-sm xl:text-base 2xl:text-lg text-[#5a7fa0] mb-1.5 sm:mb-2 md:mb-2 xl:mb-3 2xl:mb-4 block text-left">
                      Поканени
                      <span className="text-[#94a3b8] text-[10px] sm:text-xs ml-1">({currentSlot.inviteeEmails.length})</span>
                    </label>

                    {/* Email list with virtual scroll for 4+ items */}
                    <div
                      className={`rounded-xl sm:rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden ${
                        currentSlot.inviteeEmails.length > 4 ? 'max-h-[120px] sm:max-h-[140px] overflow-y-auto' : ''
                      }`}
                      style={{
                        // Enable smooth scrolling and hide scrollbar styling
                        scrollbarWidth: 'thin',
                        scrollbarColor: '#cbd5e1 transparent',
                      }}
                    >
                      <div className="divide-y divide-slate-100">
                        {currentSlot.inviteeEmails.map((email, index) => (
                          <div
                            key={index}
                            className="px-3 sm:!px-4 py-!1.5 sm:py-2 text-[11px] sm:text-xs md:text-sm text-[#4a7099] truncate hover:bg-slate-50 transition-colors"
                            title={email}
                          >
                            {email}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Email section - only show for available slots */}
                {isAvailable && (
                  <div className="mt-4 sm:mt-5 md:mt-6 xl:mt-7 2xl:mt-8 text-left">
                    <label className="text-xs sm:text-xs md:text-sm xl:text-base 2xl:text-lg text-[#5a7fa0] mb-1.5 sm:mb-2 md:mb-2 xl:mb-3 2xl:mb-4 block text-left">
                      Имейли за покана
                      <span className="text-[#94a3b8] text-[10px] sm:text-xs ml-1">(по избор)</span>
                    </label>

                    {/* Email chips */}
                    {inviteeEmails.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-2 sm:mb-2.5">
                        {inviteeEmails.map((email, index) => (
                          <div
                            key={index}
                            className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 rounded-full px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs group hover:bg-blue-200 transition-colors"
                          >
                            <span className="truncate max-w-[120px] sm:max-w-[150px]">{email}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveEmail(index)}
                              className="ml-0.5 text-blue-600 hover:text-blue-800 focus:outline-none"
                              disabled={isBooking}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Email input */}
                    <div className="relative">
                      <input
                        ref={emailInputRef}
                        type="email"
                        value={emailInput}
                        onChange={(e) => handleEmailInputChange(e.target.value)}
                        onKeyDown={handleEmailKeyDown}
                        onBlur={() => {
                          // Add email on blur if there's valid input
                          if (emailInput.trim()) {
                            handleAddEmail();
                          }
                        }}
                        placeholder={inviteeEmails.length === 0 ? "email@example.com" : "Добави още..."}
                        className={`w-full rounded-xl sm:rounded-2xl md:rounded-2xl xl:rounded-3xl bg-white px-3 sm:px-4 md:px-4 xl:px-5 2xl:px-6 !py-1 sm:!py-1.5 md:!py-1.5 xl:!py-2 2xl:!py-3 text-sm sm:text-sm md:text-base xl:text-lg 2xl:text-xl text-[#2d5a87] placeholder:text-[#94a3b8] text-center focus:outline-none focus:ring-2 focus:ring-blue-400/50 border transition-all shadow-sm ${
                          emailError ? 'border-red-300 focus:ring-red-400/50' : 'border-slate-200'
                        }`}
                        disabled={isBooking || !canAddMoreEmails(inviteeEmails.length)}
                      />
                    </div>

                    {/* Email error message */}
                    {emailError && (
                      <div className="flex items-center gap-1 mt-1.5 text-red-500 text-[10px] sm:text-xs">
                        <AlertCircle className="w-3 h-3" />
                        {emailError}
                      </div>
                    )}

                    {/* Email count indicator */}
                    <div className="flex justify-between items-center mt-1.5 text-[10px] sm:text-xs text-[#94a3b8]">
                      <span>Натиснете Enter или запетая за добавяне</span>
                      <span>{inviteeEmails.length}/{MAX_INVITEE_EMAILS}</span>
                    </div>
                  </div>
                )}

                {isAvailable && (
                  <div className="mt-4 sm:mt-5 md:mt-6 xl:mt-7 2xl:mt-8 text-left">
                    <label className="text-xs sm:text-xs md:text-sm xl:text-base 2xl:text-lg text-[#5a7fa0] mb-1.5 sm:mb-2 md:mb-2 xl:mb-3 2xl:mb-4 !mt-2 block">Крайно време</label>
                    <Listbox value={duration} onChange={setDuration} disabled={isBooking}>
                      {({ open }) => {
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

              <div className="mt-auto pt-4 sm:pt-5 md:pt-6 xl:pt-8 2xl:pt-10 w-full max-w-[240px] sm:max-w-[270px] md:max-w-[300px] xl:max-w-[360px] 2xl:max-w-[420px]">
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
