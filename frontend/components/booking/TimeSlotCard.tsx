'use client';

import { TimeSlot } from '@/types';
import { useBookingStore } from '@/store/bookingStore';
import { CheckCircle, Lock } from 'lucide-react';

interface TimeSlotCardProps {
  slot: TimeSlot;
  onClick: () => void;
}

export function TimeSlotCard({ slot, onClick }: TimeSlotCardProps) {
  const { previewSlots } = useBookingStore();
  const isPreview = previewSlots.includes(slot.hour);

  const getStatusStyles = () => {
    const status = slot.status as string;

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
  const isInteractive = slot.status !== 'blocked' && status !== 'блокиран';
  const isReserved = slot.status === 'reserved' || status === 'резервиран';
  const isAvailable = slot.status === 'available' || status === 'свободен';

  return (
    <div
      onClick={isInteractive ? onClick : undefined}
      className={`
        ${styles.wrapper}
        relative flex h-full w-full flex-col items-center justify-center
        rounded-[18px] p-4 sm:p-5
        bg-white/60 backdrop-blur-xl
        border border-white/40
        shadow-[0_4px_20px_rgba(0,0,0,0.04)]
        transition-all duration-300 ease-out
        active:scale-[0.98]
      `}
      style={{
        animationDelay: `${slot.hour * 15}ms`,
        aspectRatio: '1'
      }}
    >
      {/* Time */}
      <div className="text-2xl sm:text-3xl font-semibold text-slate-800 leading-none text-center">
        {slot.time}
      </div>

      {/* User name for reserved slots */}
      {isReserved && slot.userName && (
        <div className="text-xs sm:text-sm text-slate-600/80 font-medium truncate mt-1 text-center">
          {slot.userName}
        </div>
      )}

      {/* Icon in bottom-right corner */}
      <div className="absolute bottom-4 right-4">
        {isAvailable && (
          <div className="rounded-full bg-emerald-500 p-2 flex items-center justify-center">
            <svg className="h-5 w-5 sm:h-6 sm:w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
        )}
        {(isReserved || !isAvailable) && (
          <div className={`rounded-full p-2 ${styles.lockIcon}`}>
            <Lock className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} />
          </div>
        )}
      </div>
    </div>
  );
}
