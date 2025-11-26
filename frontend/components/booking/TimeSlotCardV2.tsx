'use client';

import { TimeSlot } from '@/types';
import { useBookingStore } from '@/store/bookingStore';
import { Lock } from 'lucide-react';
import { isToday } from 'date-fns';

export interface SlotGroup {
  slots: TimeSlot[];
  startTime: string;
  endTime: string;
  isMerged: boolean;
  spanColumns: number;
  // For cross-row bookings
  isFirstChunk?: boolean;
  isLastChunk?: boolean;
  isMiddleChunk?: boolean;
  fullStartTime?: string;
  fullEndTime?: string;
  bookingId?: number;
  // Arrow positioning for cross-row bookings
  nextChunkStartColumn?: number; // Column where next chunk starts (for down arrow)
  prevChunkEndColumn?: number;   // Column where previous chunk ends (for up arrow)
  currentChunkStartColumn?: number; // This chunk's start column
  currentChunkEndColumn?: number;   // This chunk's end column
}

interface TimeSlotCardV2Props {
  group: SlotGroup;
  currentDate: Date;
  onClick: (slot: TimeSlot) => void;
}

export function TimeSlotCardV2({ group, currentDate, onClick }: TimeSlotCardV2Props) {
  const { previewSlots } = useBookingStore();
  const firstSlot = group.slots[0];
  const isPreview = group.slots.some(slot => previewSlots.includes(slot.hour));

  // Check if slot is in the past for today
  const isPastSlot = (() => {
    if (!isToday(currentDate)) return false;

    const now = new Date();
    const [hours, minutes] = firstSlot.time.split(':').map(Number);
    const slotTime = new Date();
    slotTime.setHours(hours, minutes, 0, 0);

    return slotTime < now;
  })();

  const status = firstSlot.status as string;
  const isReserved = firstSlot.status === 'reserved' || status === 'резервиран';
  const isAvailable = firstSlot.status === 'available' || status === 'свободен';
  const isBlocked = firstSlot.status === 'blocked' || status === 'блокиран';
  const isInteractive = !isBlocked && !isPastSlot;

  const getStatusStyles = () => {
    // Past slots should be greyed out and unclickable
    if (isPastSlot) {
      return {
        wrapper: 'cursor-not-allowed opacity-50',
        background: 'bg-white/60',
        label: 'text-slate-400/70',
        lockIcon: 'text-slate-400 bg-slate-400/10',
      };
    }

    if (isPreview && isAvailable) {
      return {
        wrapper: 'cursor-pointer',
        background: 'bg-white/60',
        label: 'text-slate-500/70',
        lockIcon: 'text-rose-500/80 bg-rose-500/10',
      };
    }

    if (isAvailable) {
      return {
        wrapper: 'cursor-pointer hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)]',
        background: 'bg-white/60',
        label: 'text-slate-500/70',
        lockIcon: '',
      };
    }

    if (isReserved) {
      // All reserved slots get transparent red background (same style as merged)
      return {
        wrapper: 'cursor-pointer hover:shadow-[0_8px_30px_rgba(239,68,68,0.15)]',
        background: 'bg-red-500/20',
        label: 'text-red-700/80',
        lockIcon: 'text-red-500/80 bg-red-500/10',
      };
    }

    // blocked
    return {
      wrapper: 'cursor-not-allowed opacity-60',
      background: 'bg-white/60',
      label: 'text-slate-400/70',
      lockIcon: 'text-slate-400 bg-slate-400/10',
    };
  };

  const styles = getStatusStyles();

  const handleClick = (e: React.MouseEvent) => {
    if (isInteractive) {
      e.preventDefault();
      e.stopPropagation();
      // For merged cards, pass a slot with the full time range info
      if (group.isMerged) {
        // Use full booking range for cross-row, otherwise chunk range
        const displayStartTime = group.fullStartTime || group.startTime;
        const displayEndTime = group.fullEndTime || group.endTime;

        const mergedSlot: TimeSlot = {
          ...firstSlot,
          time: displayStartTime,
          mergedEndTime: displayEndTime,
          mergedSlotCount: group.slots.length,
        } as TimeSlot & { mergedEndTime?: string; mergedSlotCount?: number };
        onClick(mergedSlot);
      } else {
        onClick(firstSlot);
      }
    }
  };

  // Format time range for merged cards
  // For cross-row chunks, show the full booking time range
  const fullRange = group.fullStartTime && group.fullEndTime
    ? `${group.fullStartTime} - ${group.fullEndTime}`
    : null;
  const chunkRange = `${group.startTime} - ${group.endTime}`;
  const timeDisplay = group.isMerged
    ? (fullRange || chunkRange)
    : firstSlot.time;

  // Calculate full duration for cross-row bookings
  const getFullDuration = () => {
    if (group.fullStartTime && group.fullEndTime) {
      const [startH, startM] = group.fullStartTime.split(':').map(Number);
      const [endH, endM] = group.fullEndTime.split(':').map(Number);
      return (endH * 60 + endM) - (startH * 60 + startM);
    }
    return group.slots.length * 30;
  };
  const totalDuration = getFullDuration();

  // Determine border radius based on chunk position
  const getBorderRadius = () => {
    if (!group.isMerged) return 'rounded-[18px]';

    // Cross-row booking chunks
    if (group.isFirstChunk && !group.isLastChunk) {
      // First chunk - round top, flat bottom
      return 'rounded-t-[18px] rounded-b-[6px]';
    }
    if (group.isLastChunk && !group.isFirstChunk) {
      // Last chunk - flat top, round bottom
      return 'rounded-t-[6px] rounded-b-[18px]';
    }
    if (group.isMiddleChunk) {
      // Middle chunk - minimal rounding
      return 'rounded-[6px]';
    }
    // Single-row merged (both first and last)
    return 'rounded-[18px]';
  };

  // Get user name - for merged cards, show the name from the first slot
  const userName = firstSlot.userName;

  return (
    <div
      onClick={handleClick}
      onTouchEnd={isInteractive ? (e) => {
        e.preventDefault();
        // For merged cards, pass a slot with the full time range info
        if (group.isMerged) {
          const displayStartTime = group.fullStartTime || group.startTime;
          const displayEndTime = group.fullEndTime || group.endTime;

          const mergedSlot: TimeSlot = {
            ...firstSlot,
            time: displayStartTime,
            mergedEndTime: displayEndTime,
            mergedSlotCount: group.slots.length,
          } as TimeSlot & { mergedEndTime?: string; mergedSlotCount?: number };
          onClick(mergedSlot);
        } else {
          onClick(firstSlot);
        }
      } : undefined}
      className={`
        ${styles.wrapper}
        relative flex h-full w-full flex-col items-center justify-center
        ${getBorderRadius()} p-4 sm:p-5
        ${styles.background} backdrop-blur-xl
        border ${isReserved ? 'border-red-300/50' : 'border-white/40'}
        shadow-[0_4px_20px_rgba(0,0,0,0.04)]
        transition-all duration-300 ease-out
        active:scale-[0.98]
        animate-scale-in
        select-none
      `}
      style={{
        animationDelay: `${firstSlot.hour * 15}ms`,
        aspectRatio: group.isMerged ? undefined : '1',
        gridColumn: group.isMerged ? `span ${group.spanColumns}` : undefined,
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent'
      }}
    >
      {/* Time */}
      <div className={`
        ${group.isMerged ? 'text-lg sm:text-xl md:text-2xl xl:text-2xl 2xl:text-3xl' : 'text-xl sm:text-2xl md:text-3xl xl:text-3xl 2xl:text-4xl'}
        font-semibold leading-none text-center
        ${isReserved ? 'text-red-700' : 'text-[#2d5a87]'}
      `}>
        {timeDisplay}
      </div>

      {/* User name for reserved slots */}
      {isReserved && userName && (
        <div className={`
          text-[10px] sm:text-xs md:text-sm xl:text-sm 2xl:text-base font-medium truncate mt-0.5 sm:mt-1 md:mt-1 xl:mt-1 text-center
          text-red-600/80
        `}>
          {userName}
        </div>
      )}

      {/* Slot count badge for merged cards */}
      {group.isMerged && (
        <div className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-red-500/80 text-white text-[10px] sm:text-xs !px-2.5 !py-1 rounded-full font-medium flex items-center gap-1">
          {group.isLastChunk && !group.isFirstChunk && <span>↑</span>}
          {totalDuration} мин
          {group.isFirstChunk && !group.isLastChunk && <span>↓</span>}
        </div>
      )}

      {/* Continuation indicator for cross-row bookings - Down arrow */}
      {(group.isFirstChunk || group.isMiddleChunk) && !group.isLastChunk && group.nextChunkStartColumn !== undefined && (() => {
        const start = group.currentChunkStartColumn ?? 0;
        const end = group.currentChunkEndColumn ?? 0;
        const target = group.nextChunkStartColumn;

        // Determine position and rotation based on target direction
        // Target is to the left of current chunk
        const isTargetLeft = target < start;
        // Target is to the right of current chunk
        const isTargetRight = target > end;
        // Target overlaps or is directly below
        const isTargetBelow = !isTargetLeft && !isTargetRight;

        // Position: left corner, right corner, or center
        const positionClass = isTargetLeft
          ? 'bottom-1 left-2'
          : isTargetRight
            ? 'bottom-1 right-2'
            : 'bottom-1 left-1/2 -translate-x-1/2';

        // Rotation: down-left (135°), down-right (45°), or straight down (90°)
        const rotation = isTargetLeft ? 135 : isTargetRight ? 45 : 90;

        return (
          <div
            className={`absolute ${positionClass} text-red-400 text-sm font-bold`}
            style={{ transform: `rotate(${rotation}deg)${isTargetBelow ? ' translateX(-50%)' : ''}` }}
          >
            ➤
          </div>
        );
      })()}
      {/* Continuation indicator for cross-row bookings - Up arrow */}
      {(group.isLastChunk || group.isMiddleChunk) && !group.isFirstChunk && group.prevChunkEndColumn !== undefined && (() => {
        const start = group.currentChunkStartColumn ?? 0;
        const end = group.currentChunkEndColumn ?? 0;
        const target = group.prevChunkEndColumn;

        // Determine position and rotation based on target direction
        // Target is to the left of current chunk
        const isTargetLeft = target < start;
        // Target is to the right of current chunk
        const isTargetRight = target > end;
        // Target overlaps or is directly above
        const isTargetAbove = !isTargetLeft && !isTargetRight;

        // Position: left corner, right corner, or center
        const positionClass = isTargetLeft
          ? 'top-1 left-2'
          : isTargetRight
            ? 'top-1 right-2'
            : 'top-1 left-1/2 -translate-x-1/2';

        // Rotation: up-left (-135°), up-right (-45°), or straight up (-90°)
        const rotation = isTargetLeft ? -135 : isTargetRight ? -45 : -90;

        return (
          <div
            className={`absolute ${positionClass} text-red-400 text-sm font-bold`}
            style={{ transform: `rotate(${rotation}deg)${isTargetAbove ? ' translateX(-50%)' : ''}` }}
          >
            ➤
          </div>
        );
      })()}

      {/* Icon in bottom-right corner */}
      <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 md:bottom-4 md:right-4 xl:bottom-4 xl:right-4 2xl:bottom-5 2xl:right-5">
        {isAvailable && !isPastSlot && (
          <div className="rounded-full bg-emerald-500 p-1.5 sm:p-2 md:p-2 xl:p-2 2xl:p-2.5 flex items-center justify-center">
            <svg className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 xl:h-6 xl:w-6 2xl:h-7 2xl:w-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
        )}
        {(isReserved || isBlocked || isPastSlot) && (
          <div className={`rounded-full p-1.5 sm:p-2 md:p-2 xl:p-2 2xl:p-2.5 ${styles.lockIcon}`}>
            <Lock className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 xl:h-6 xl:w-6 2xl:h-7 2xl:w-7" strokeWidth={2.5} />
          </div>
        )}
      </div>
    </div>
  );
}
