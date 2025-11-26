'use client';

import { TimeSlotCardV2, SlotGroup } from './TimeSlotCardV2';
import { MenuCard } from './MenuCard';
import { useBookingStore } from '@/store/bookingStore';
import { TimeSlot } from '@/types';
import { Clock } from 'lucide-react';

interface DailyViewV2Props {
  onSlotClick: (slot: TimeSlot) => void;
  currentDate: Date;
  onDateChange: (date: Date) => void;
}

const COLUMNS = 5;

// Helper to calculate end time (add 30 minutes to slot time)
function getEndTime(slot: TimeSlot): string {
  const [hours, minutes] = slot.time.split(':').map(Number);
  const totalMinutes = hours * 60 + minutes + 30;
  const endHours = Math.floor(totalMinutes / 60);
  const endMins = totalMinutes % 60;
  return `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`;
}

// First pass: find all bookings and their full slot ranges
function findBookingRanges(slots: TimeSlot[]): Map<number | string, { slots: number[], startTime: string, endTime: string }> {
  const bookings = new Map<number | string, { slots: number[], startTime: string, endTime: string }>();

  slots.forEach((slot, index) => {
    const status = slot.status as string;
    const isReserved = slot.status === 'reserved' || status === 'резервиран';

    if (isReserved && (slot.bookingId || slot.userName)) {
      const key = slot.bookingId || `user_${slot.userName}`;

      if (!bookings.has(key)) {
        bookings.set(key, {
          slots: [index],
          startTime: slot.time,
          endTime: getEndTime(slot),
        });
      } else {
        const booking = bookings.get(key)!;
        booking.slots.push(index);
        booking.endTime = getEndTime(slot);
      }
    }
  });

  return bookings;
}

// Group consecutive reserved slots, handling cross-row bookings
function groupSlots(slots: TimeSlot[]): SlotGroup[] {
  const groups: SlotGroup[] = [];
  const bookingRanges = findBookingRanges(slots);
  const processedIndices = new Set<number>();

  let i = 0;

  while (i < slots.length) {
    if (processedIndices.has(i)) {
      i++;
      continue;
    }

    const currentSlot = slots[i];
    const status = currentSlot.status as string;
    const isReserved = currentSlot.status === 'reserved' || status === 'резервиран';

    if (!isReserved) {
      // Single non-reserved slot
      groups.push({
        slots: [currentSlot],
        startTime: currentSlot.time,
        endTime: getEndTime(currentSlot),
        isMerged: false,
        spanColumns: 1,
      });
      processedIndices.add(i);
      i++;
      continue;
    }

    // Get the full booking info
    const bookingKey = currentSlot.bookingId || `user_${currentSlot.userName}`;
    const fullBooking = bookingRanges.get(bookingKey);

    if (!fullBooking) {
      // Single reserved slot without booking info
      groups.push({
        slots: [currentSlot],
        startTime: currentSlot.time,
        endTime: getEndTime(currentSlot),
        isMerged: false,
        spanColumns: 1,
      });
      processedIndices.add(i);
      i++;
      continue;
    }

    // Group this booking's slots by row
    const slotsByRow = new Map<number, number[]>();
    fullBooking.slots.forEach(slotIndex => {
      const row = Math.floor(slotIndex / COLUMNS);
      if (!slotsByRow.has(row)) {
        slotsByRow.set(row, []);
      }
      slotsByRow.get(row)!.push(slotIndex);
    });

    const rows = Array.from(slotsByRow.keys()).sort((a, b) => a - b);
    const isMultiRow = rows.length > 1;

    // Create a chunk for each row
    rows.forEach((row, rowIndex) => {
      const rowSlotIndices = slotsByRow.get(row)!.sort((a, b) => a - b);
      const rowSlots = rowSlotIndices.map(idx => slots[idx]);
      const firstSlotInChunk = rowSlots[0];
      const lastSlotInChunk = rowSlots[rowSlots.length - 1];

      // Mark all these indices as processed
      rowSlotIndices.forEach(idx => processedIndices.add(idx));

      const isFirstChunk = rowIndex === 0;
      const isLastChunk = rowIndex === rows.length - 1;
      const isMiddleChunk = !isFirstChunk && !isLastChunk;

      // Calculate column positions for arrow pointing
      const currentChunkStartColumn = rowSlotIndices[0] % COLUMNS;
      const currentChunkEndColumn = rowSlotIndices[rowSlotIndices.length - 1] % COLUMNS;

      // Get next chunk's start column (for down arrow)
      let nextChunkStartColumn: number | undefined;
      if (!isLastChunk && rowIndex < rows.length - 1) {
        const nextRow = rows[rowIndex + 1];
        const nextRowIndices = slotsByRow.get(nextRow)!.sort((a, b) => a - b);
        nextChunkStartColumn = nextRowIndices[0] % COLUMNS;
      }

      // Get previous chunk's end column (for up arrow)
      let prevChunkEndColumn: number | undefined;
      if (!isFirstChunk && rowIndex > 0) {
        const prevRow = rows[rowIndex - 1];
        const prevRowIndices = slotsByRow.get(prevRow)!.sort((a, b) => a - b);
        prevChunkEndColumn = prevRowIndices[prevRowIndices.length - 1] % COLUMNS;
      }

      groups.push({
        slots: rowSlots,
        startTime: firstSlotInChunk.time,
        endTime: getEndTime(lastSlotInChunk),
        isMerged: rowSlots.length >= 2 || isMultiRow,
        spanColumns: rowSlots.length,
        // Cross-row info
        isFirstChunk: isMultiRow ? isFirstChunk : undefined,
        isLastChunk: isMultiRow ? isLastChunk : undefined,
        isMiddleChunk: isMultiRow ? isMiddleChunk : undefined,
        fullStartTime: isMultiRow ? fullBooking.startTime : undefined,
        fullEndTime: isMultiRow ? fullBooking.endTime : undefined,
        bookingId: currentSlot.bookingId,
        // Arrow positioning
        nextChunkStartColumn: isMultiRow ? nextChunkStartColumn : undefined,
        prevChunkEndColumn: isMultiRow ? prevChunkEndColumn : undefined,
        currentChunkStartColumn: isMultiRow ? currentChunkStartColumn : undefined,
        currentChunkEndColumn: isMultiRow ? currentChunkEndColumn : undefined,
      });
    });

    i++;
  }

  // Sort groups by their first slot's position to maintain grid order
  groups.sort((a, b) => {
    const aIndex = slots.indexOf(a.slots[0]);
    const bIndex = slots.indexOf(b.slots[0]);
    return aIndex - bIndex;
  });

  return groups;
}

export function DailyViewV2({ onSlotClick, currentDate, onDateChange }: DailyViewV2Props) {
  const { slots, isLoading } = useBookingStore();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full w-full">
        <div
          className="grid grid-cols-5 auto-rows-fr w-full place-items-center"
          style={{ gap: 'clamp(1rem, 2.5vmin, 2.5rem)' }}
        >
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="bg-slate-200 rounded-lg sm:rounded-xl md:rounded-2xl animate-pulse w-full h-full"
              style={{
                aspectRatio: '1'
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className="flex items-center justify-center h-full w-full">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-slate-100 rounded-full mb-4">
            <Clock className="w-10 h-10 text-slate-400 animate-pulse" />
          </div>
          <div className="text-slate-500 text-lg font-medium">
            Зареждане...
          </div>
        </div>
      </div>
    );
  }

  // Filter and group slots
  const filteredSlots = slots.filter((slot) => slot.hour !== 19);
  const groupedSlots = groupSlots(filteredSlots);

  return (
    <div
      className="grid grid-cols-5 auto-rows-fr w-full h-full place-items-center animate-fade-in"
      style={{ gap: 'clamp(1rem, 2.5vmin, 2.5rem)' }}
    >
      {groupedSlots.map((group, index) => (
        <TimeSlotCardV2
          key={`group-${group.slots[0].hour}-${index}`}
          group={group}
          currentDate={currentDate}
          onClick={onSlotClick}
        />
      ))}
      <MenuCard currentDate={currentDate} onDateChange={onDateChange} />
    </div>
  );
}
