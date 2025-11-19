'use client';

import { TimeSlot } from '@/types';
import { formatTimeDisplay } from '@/lib/utils';
import { Clock, DoorClosed, Lock, CheckCircle } from 'lucide-react';
import { useBookingStore } from '@/store/bookingStore';

interface TimeSlotCardProps {
  slot: TimeSlot;
  onClick: () => void;
}

export function TimeSlotCard({ slot, onClick }: TimeSlotCardProps) {
  const { previewSlots } = useBookingStore();
  const isPreview = previewSlots.includes(slot.hour);

  const getStatusStyles = () => {
    // If this slot is in preview mode, show red styling
    if (isPreview && (slot.status === 'available' || slot.status === 'свободен')) {
      return {
        bg: 'bg-gradient-to-br from-red-500 to-red-700',
        text: 'text-white',
        cursor: 'cursor-pointer',
        shadow: 'shadow-xl shadow-red-500/40',
        icon: CheckCircle,
      };
    }


    switch (slot.status) {
      case 'свободен': // available
      case 'available':
        return {
          bg: 'bg-gradient-to-br from-slate-200 to-slate-300',
          text: 'text-[#4EB21E]',
          cursor: 'cursor-pointer',
          shadow: 'shadow-xl shadow-slate-400/40',
          icon: CheckCircle,
        };
      case 'резервиран': // reserved
      case 'reserved':
        return {
          bg: 'bg-gradient-to-br from-slate-200 to-slate-300',
          text: 'text-[#FE0024]',
          cursor: 'cursor-pointer',
          shadow: 'shadow-xl shadow-slate-400/40',
          icon: DoorClosed,
        };
      case 'блокиран': // blocked
      case 'blocked':
        return {
          bg: 'bg-gradient-to-br from-slate-200 to-slate-300',
          text: 'text-slate-600',
          cursor: 'cursor-not-allowed',
          shadow: 'shadow-lg shadow-slate-300/50',
          icon: Lock,
        };
      default:
        // Fallback for any unexpected status
        return {
          bg: 'bg-gradient-to-br from-slate-200 to-slate-300',
          text: 'text-slate-600',
          cursor: 'cursor-not-allowed',
          shadow: 'shadow-lg shadow-slate-300/50',
          icon: Lock,
        };
    }
  };

  const styles = getStatusStyles();
  const isInteractive = slot.status !== 'blocked' && slot.status !== 'блокиран';
  const StatusIcon = styles.icon;

  return (
    <div
      onClick={isInteractive ? onClick : undefined}
      className={`
        ${styles.bg}
        ${styles.text}
        ${styles.cursor}
        ${styles.shadow}
        rounded-lg sm:rounded-xl md:rounded-2xl p-2 sm:p-2.5 md:p-3
        transition-all duration-200 ease-out
        flex flex-col items-center justify-center
        w-full h-full
        animate-scale-in
        backdrop-blur-sm
        border border-white/20
        active:scale-95
        hover:scale-[1.02]
        relative
        overflow-hidden
      `}
      style={{
        animationDelay: `${slot.hour * 15}ms`,
        aspectRatio: '1'
      }}
    >
      {/* Subtle gradient overlay for depth */}
      <div className="absolute inset-0 rounded-lg sm:rounded-xl md:rounded-2xl lg:rounded-3xl bg-gradient-to-t from-black/10 to-transparent" />

      {/* Content */}
      <div className="text-center w-full relative z-10 flex flex-col items-center justify-center gap-1 sm:gap-1.5 h-full">
        {/* Status Icon */}
        <div className="flex justify-center flex-shrink-0">
          <StatusIcon className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 drop-shadow-lg" strokeWidth={2.5} />
        </div>

        {/* Time */}
        <div className="text-base sm:text-lg md:text-xl font-bold drop-shadow-lg flex-shrink-0 leading-tight">
          {slot.time}
        </div>

        {/* User name for reserved slots */}
        {(slot.status === 'reserved' || slot.status === 'резервиран') && slot.userName && (
          <div className="text-xs sm:text-sm font-semibold opacity-95 truncate px-1 max-w-full flex-shrink-0 leading-tight">
            {slot.userName}
          </div>
        )}
      </div>
    </div>
  );
}
