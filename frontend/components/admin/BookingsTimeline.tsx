'use client';

import { useMemo } from 'react';
import { Calendar, Clock, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { bg } from 'date-fns/locale';
import { Booking, TIME_SLOTS, BOOKING_CONSTANTS } from '@/types/booking';
import {
  formatDateTime,
  formatTime,
  formatDuration,
  getUserInitials,
  getBookingPosition,
  getBookingVerticalPosition,
  getBookingColor,
} from '@/lib/formatting';

interface Props {
  bookings: Booking[];
  onEdit: (booking: Booking) => void;
  onDelete: (id: number) => void;
}

export default function BookingsTimeline({ bookings, onEdit, onDelete }: Props) {
  const groupedBookings = useMemo(() => {
    const groups: { [key: string]: Booking[] } = {};

    bookings.forEach((booking) => {
      const dateKey = format(parseISO(booking.start_time), 'yyyy-MM-dd');
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(booking);
    });

    return Object.entries(groups)
      .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
      .slice(0, 10);
  }, [bookings]);

  if (groupedBookings.length === 0) {
    return (
      <div className="bg-white/70 backdrop-blur-xl rounded-2xl shadow-lg border border-white/50 flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center py-16 px-4">
            <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-blue-50 mb-4">
              <Calendar className="h-8 w-8 sm:h-10 sm:w-10 text-blue-400" />
            </div>
            <h3 className="text-lg sm:text-xl font-semibold text-slate-800 mb-2">Няма намерени резервации</h3>
            <p className="text-xs sm:text-sm text-slate-500">
              Опитайте да промените филтрите.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/70 backdrop-blur-xl rounded-2xl shadow-lg border border-white/50 flex-1 flex flex-col overflow-hidden">
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Timeline Header */}
        <div className="flex border-b border-blue-200/50 bg-gradient-to-b from-white/80 to-blue-50/50 sticky top-0 z-20">
          <div className="w-28 sm:w-32 lg:w-36 flex-shrink-0 px-3 sm:px-4 py-3 sm:py-4 border-r border-blue-200/50 bg-white/50">
            <span className="text-[10px] sm:text-xs font-bold text-blue-600/70 uppercase tracking-wider">Дата</span>
          </div>
          <div className="flex-1 overflow-x-auto">
            <div className="flex" style={{ minWidth: `${TIME_SLOTS.length * BOOKING_CONSTANTS.TIME_SLOT_WIDTH}px` }}>
              {TIME_SLOTS.map((hour, idx) => (
                <div
                  key={hour}
                  className={`py-3 sm:py-4 text-center border-r ${idx === TIME_SLOTS.length - 1 ? 'border-r-0' : 'border-blue-200/30'} relative flex-shrink-0`}
                  style={{ width: `${BOOKING_CONSTANTS.TIME_SLOT_WIDTH}px` }}
                >
                  <span className="text-xs sm:text-sm font-bold text-slate-700 whitespace-nowrap">
                    {hour}:00
                  </span>
                  <div className="absolute left-1/2 bottom-0 -translate-x-px w-px h-2 bg-blue-300/50"></div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Timeline Body */}
        <div className="flex-1 overflow-auto scrollbar-thin scrollbar-thumb-blue-300 scrollbar-track-blue-50">
          {groupedBookings.map(([date, dayBookings]) => {
            let maxLanes = 1;
            dayBookings.forEach((_, index) => {
              const verticalPos = getBookingVerticalPosition(dayBookings, index, getBookingPosition);
              maxLanes = Math.max(maxLanes, verticalPos.totalLanes);
            });

            const baseHeight = 80;
            const minHeight = Math.max(100, baseHeight * maxLanes);

            return (
              <div key={date} className="flex border-b border-blue-100/50 hover:bg-blue-50/30 transition-all duration-200">
                {/* Date Label */}
                <div className="w-28 sm:w-32 lg:w-36 flex-shrink-0 px-3 sm:px-4 py-4 sm:py-5 border-r border-blue-200/50 flex flex-col justify-center bg-white/30">
                  <div className="text-sm sm:text-base font-bold text-slate-800 leading-tight">
                    {format(parseISO(date), 'dd MMM', { locale: bg })}
                  </div>
                  <div className="text-[10px] sm:text-xs text-slate-500 mt-0.5 font-medium leading-tight">
                    {format(parseISO(date), 'yyyy', { locale: bg })}
                  </div>
                  <div className="text-[10px] sm:text-xs text-blue-600 mt-2 font-bold leading-tight bg-blue-100/50 px-2 py-1 rounded-md inline-block w-fit">
                    {dayBookings.length} {dayBookings.length === 1 ? 'рез.' : 'рез.'}
                  </div>
                </div>

                {/* Timeline Grid */}
                <div className="flex-1 overflow-x-auto">
                  <div
                    className="relative py-3"
                    style={{ minHeight: `${minHeight}px`, minWidth: `${TIME_SLOTS.length * BOOKING_CONSTANTS.TIME_SLOT_WIDTH}px` }}
                  >
                    {/* Time grid lines */}
                    <div className="absolute inset-0 flex pointer-events-none">
                      {TIME_SLOTS.map((hour, idx) => (
                        <div
                          key={hour}
                          className={`border-r ${idx === TIME_SLOTS.length - 1 ? 'border-r-0' : 'border-blue-100/50'} relative flex-shrink-0`}
                          style={{ width: `${BOOKING_CONSTANTS.TIME_SLOT_WIDTH}px` }}
                        >
                          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-blue-50"></div>
                        </div>
                      ))}
                    </div>

                    {/* Booking blocks */}
                    <div className="relative h-full">
                      {dayBookings.map((booking, bookingIndex) => {
                        const position = getBookingPosition(booking);
                        const verticalPos = getBookingVerticalPosition(dayBookings, bookingIndex, getBookingPosition);
                        const colorClass = getBookingColor(bookingIndex);

                        const isShortBooking = position.duration <= 30;
                        const isMediumBooking = position.duration > 30 && position.duration <= 60;

                        return (
                          <div
                            key={booking.id}
                            className={`group absolute rounded-xl border-2 px-3 py-2.5 shadow-lg hover:shadow-xl transition-all duration-200 cursor-pointer ${colorClass} flex flex-col justify-center overflow-visible hover:scale-[1.02] hover:z-20`}
                            style={{
                              left: `calc(${position.left} + 4px)`,
                              width: `calc(${position.width} - 8px)`,
                              top: `calc(${verticalPos.top} + 4px)`,
                              height: `calc(${verticalPos.height} - 8px)`,
                              zIndex: 10,
                              minWidth: isShortBooking ? '90px' : isMediumBooking ? '100px' : '80px',
                            }}
                            onClick={() => onEdit(booking)}
                            title={`${booking.user_name} - ${formatDateTime(booking.start_time)} (${formatDuration(booking)})`}
                          >
                            {/* Left edge indicator */}
                            <div className="absolute left-0 top-0 bottom-0 w-1 sm:w-1.5 bg-current opacity-50 rounded-l-lg"></div>

                            {/* Right edge indicator */}
                            {booking.end_time && (
                              <div className="absolute right-0 top-0 bottom-0 w-1 sm:w-1.5 bg-current opacity-50 rounded-r-lg"></div>
                            )}

                            {/* Duration badge for short bookings */}
                            {isShortBooking && (
                              <div className="absolute -top-1.5 -right-1.5 bg-white border-2 border-current rounded-full px-1.5 py-0.5 text-[7px] sm:text-[8px] font-black shadow-md">
                                {formatDuration(booking)}
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-1 h-full relative z-10">
                              <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 flex-1">
                                <div className={`flex-shrink-0 rounded-full bg-white shadow-md flex items-center justify-center font-extrabold ring-2 ring-current ring-opacity-30 ${
                                  isShortBooking
                                    ? 'w-5 h-5 text-[7px] sm:w-6 sm:h-6 sm:text-[8px]'
                                    : 'w-5 h-5 sm:w-6 sm:h-6 lg:w-8 lg:h-8 text-[8px] sm:text-[9px] lg:text-[10px]'
                                }`}>
                                  {getUserInitials(booking.user_name)}
                                </div>
                                <div className="flex-1 min-w-0 flex flex-col justify-center gap-0.5">
                                  <div className={`font-extrabold truncate leading-tight ${
                                    isShortBooking
                                      ? 'text-[8px] sm:text-[9px]'
                                      : 'text-[9px] sm:text-[10px] lg:text-xs'
                                  }`}>
                                    {booking.user_name}
                                  </div>
                                  <div className={`font-bold leading-tight flex items-center gap-0.5 ${
                                    isShortBooking
                                      ? 'text-[7px] sm:text-[8px]'
                                      : 'text-[8px] sm:text-[9px] lg:text-[10px]'
                                  }`}>
                                    <Clock className={`inline flex-shrink-0 ${
                                      isShortBooking ? 'h-1.5 w-1.5 sm:h-2 sm:w-2' : 'h-2 w-2 sm:h-2.5 sm:w-2.5'
                                    }`} />
                                    <span className="truncate font-mono tracking-tight">
                                      <span className="text-current opacity-100">{formatTime(booking.start_time)}</span>
                                      {booking.end_time && !isShortBooking && (
                                        <>
                                          <span className="opacity-60 mx-0.5">→</span>
                                          <span className="text-current opacity-100">{formatTime(booking.end_time)}</span>
                                        </>
                                      )}
                                      {booking.end_time && isShortBooking && (
                                        <span className="hidden sm:inline">
                                          <span className="opacity-60 mx-0.5">→</span>
                                          <span className="text-current opacity-100">{formatTime(booking.end_time)}</span>
                                        </span>
                                      )}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDelete(booking.id);
                                }}
                                className={`opacity-0 group-hover:opacity-100 transition-all duration-200 flex-shrink-0 hover:bg-red-500 hover:text-white rounded-md hover:scale-110 bg-white/80 shadow-sm ${
                                  isShortBooking ? 'p-0.5' : 'p-0.5 sm:p-1'
                                }`}
                                title="Изтрий"
                              >
                                <Trash2 className={isShortBooking ? 'h-2 w-2 sm:h-2.5 sm:w-2.5' : 'h-2.5 w-2.5 sm:h-3 sm:w-3 lg:h-3.5 lg:w-3.5'} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
