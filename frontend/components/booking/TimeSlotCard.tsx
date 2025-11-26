'use client';

import { TimeSlot } from '@/types';
import { useBookingStore } from '@/store/bookingStore';
import { CheckCircle, Lock } from 'lucide-react';
import { isToday } from 'date-fns';

interface TimeSlotCardProps {
  slot: TimeSlot;
  currentDate: Date;
  onClick: () => void;
}

export function TimeSlotCard({ slot, currentDate, onClick }: TimeSlotCardProps) {
  const { previewSlots } = useBookingStore();
  const isPreview = previewSlots.includes(slot.hour);

  // Check if slot is in the past for today
  const isPastSlot = (() => {
    if (!isToday(currentDate)) return false;

    const now = new Date();
    const [hours, minutes] = slot.time.split(':').map(Number);
    const slotTime = new Date();
    slotTime.setHours(hours, minutes, 0, 0);

    return slotTime < now;
  })();

  const getStatusStyles = () => {
    const status = slot.status as string;

    // Past slots should be greyed out and unclickable
    if (isPastSlot) {
      return {
        wrapper: 'cursor-not-allowed opacity-50',
        label: 'text-slate-400/70',
        statusIcon: '',
        lockIcon: 'text-slate-400 bg-slate-400/10',
      };
    }

    if (isPreview && (slot.status === 'available' || status === 'свободен')) {
      return {
        wrapper: 'cursor-pointer',
        label: 'text-slate-500/70',
        statusIcon: 'text-emerald-500',
        lockIcon: 'text-rose-500/80 bg-rose-500/10',
      };
    }

    if (status === 'свободен' || slot.status === 'available') {
      return {
        wrapper: 'cursor-pointer hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)]',
        label: 'text-slate-500/70',
        statusIcon: 'text-emerald-500',
        lockIcon: '',
      };
    }

    if (status === 'резервиран' || slot.status === 'reserved') {
      return {
        wrapper: 'cursor-pointer hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)]',
        label: 'text-slate-500/70',
        statusIcon: '',
        lockIcon: 'text-rose-500/80 bg-rose-500/10',
      };
    }

    // blocked or блокиран
    return {
      wrapper: 'cursor-not-allowed opacity-60',
      label: 'text-slate-400/70',
      statusIcon: '',
      lockIcon: 'text-slate-400 bg-slate-400/10',
    };
  };

  const styles = getStatusStyles();
  const status = slot.status as string;
  const isInteractive = slot.status !== 'blocked' && status !== 'блокиран' && !isPastSlot;
  const isReserved = slot.status === 'reserved' || status === 'резервиран';
  const isAvailable = slot.status === 'available' || status === 'свободен';

  const handleClick = (e: React.MouseEvent) => {
    if (isInteractive) {
      e.preventDefault();
      e.stopPropagation();
      onClick();
    }
  };

  return (
    <div
      onClick={handleClick}
      onTouchEnd={isInteractive ? (e) => {
        e.preventDefault();
        onClick();
      } : undefined}
      className={`
        ${styles.wrapper}
        relative flex h-full w-full flex-col items-center justify-center
        rounded-[18px] p-4 sm:p-5
        bg-white/60 backdrop-blur-xl
        border border-white/40
        shadow-[0_4px_20px_rgba(0,0,0,0.04)]
        transition-all duration-300 ease-out
        active:scale-[0.98]
        animate-scale-in
        select-none
      `}
      style={{
        animationDelay: `${slot.hour * 15}ms`,
        aspectRatio: '1',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent'
      }}
    >
      {/* Time */}
      <div className="text-xl sm:text-2xl md:text-3xl xl:text-3xl 2xl:text-4xl font-semibold text-[#2d5a87] leading-none text-center">
        {slot.time}
      </div>

      {/* User name for reserved slots */}
      {isReserved && slot.userName && (
        <div className="text-[10px] sm:text-xs md:text-sm xl:text-sm 2xl:text-base text-[#4a7099] font-medium truncate mt-0.5 sm:mt-1 md:mt-1 xl:mt-1 text-center">
          {slot.userName}
        </div>
      )}

      {/* Icon in bottom-right corner */}
      <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 md:bottom-4 md:right-4 xl:bottom-4 xl:right-4 2xl:bottom-5 2xl:right-5">
        {isAvailable && !isPastSlot && (
          <div className="rounded-full bg-emerald-500 p-1.5 sm:p-2 md:p-2 xl:p-2 2xl:p-2.5 flex items-center justify-center">
            <svg className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 xl:h-6 xl:w-6 2xl:h-7 2xl:w-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
        )}
        {(isReserved || !isAvailable || isPastSlot) && (
          <div className={`rounded-full p-1.5 sm:p-2 md:p-2 xl:p-2 2xl:p-2.5 ${styles.lockIcon}`}>
            <Lock className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 xl:h-6 xl:w-6 2xl:h-7 2xl:w-7" strokeWidth={2.5} />
          </div>
        )}
      </div>
    </div>
  );
}
