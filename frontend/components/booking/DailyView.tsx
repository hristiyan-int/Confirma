'use client';

import { TimeSlotCard } from './TimeSlotCard';
import { MenuCard } from './MenuCard';
import { useBookingStore } from '@/store/bookingStore';
import { TimeSlot } from '@/types';
import { Clock } from 'lucide-react';

interface DailyViewProps {
  onSlotClick: (slot: TimeSlot) => void;
  currentDate: Date;
  onDateChange: (date: Date) => void;
}

export function DailyView({ onSlotClick, currentDate, onDateChange }: DailyViewProps) {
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

  return (
    <div
      className="grid grid-cols-5 auto-rows-fr w-full h-full place-items-center animate-fade-in"
      style={{ gap: 'clamp(1rem, 2.5vmin, 2.5rem)' }}
    >
      {slots
        .filter((slot) => slot.hour !== 19) // Remove 18:00 slot (now at index 19)
        .map((slot) => (
          <TimeSlotCard
            key={slot.hour}
            slot={slot}
            currentDate={currentDate}
            onClick={() => onSlotClick(slot)}
          />
        ))}
      <MenuCard currentDate={currentDate} onDateChange={onDateChange} />
    </div>
  );
}
