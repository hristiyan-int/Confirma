'use client';

import { useRef } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { ScreenSize, Booking, DateFilter } from '@/types/admin';
import { rv } from '@/lib/admin-styles';
import { format, parseISO, isSameDay, startOfWeek, addDays, isWeekend } from 'date-fns';
import { bg } from 'date-fns/locale';
import AdminDateRangePicker from './AdminDateRangePicker';

interface Props {
  screenSize: ScreenSize;
  bookings: Booking[];
  displayDays: Date[];
  selectedWeekStart: Date;
  isCustomPeriod: boolean;
  dateFilter: DateFilter;
  showDatePicker: boolean;
  graphRef: React.RefObject<HTMLDivElement | null>;
  highlightedIds?: Set<number>;
  onNavigatePeriod: (direction: 'prev' | 'next') => void;
  onThisWeekClick: () => void;
  onDatePickerOpen: () => void;
  onDatePickerClose: () => void;
  onDateFilterChange: (filter: DateFilter) => void;
  onDownloadClick: () => void;
  onBookingClick: (booking: Booking) => void;
}

export default function AdminScheduleGraph({
  screenSize,
  bookings,
  displayDays,
  selectedWeekStart,
  isCustomPeriod,
  dateFilter,
  showDatePicker,
  graphRef,
  highlightedIds = new Set(),
  onNavigatePeriod,
  onThisWeekClick,
  onDatePickerOpen,
  onDatePickerClose,
  onDateFilterChange,
  onDownloadClick,
  onBookingClick,
}: Props) {
  const datePickerButtonRef = useRef<HTMLButtonElement>(null);

  // Filter out weekends from display
  const weekdaysOnly = displayDays.filter(day => !isWeekend(day));

  const cardStyle = {
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    borderRadius: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string,
    border: '1px solid rgba(255, 255, 255, 0.4)',
    padding: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string,
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
  };

  // Time slots from 08:00 to 18:00
  const timeSlots = Array.from({ length: 11 }, (_, i) => {
    const hour = 8 + i;
    return `${hour.toString().padStart(2, '0')}:00`;
  });

  // Get bookings for a specific day
  const getBookingsForDay = (day: Date) => {
    return bookings.filter(booking => {
      const bookingDate = parseISO(booking.start_time);
      return isSameDay(bookingDate, day);
    });
  };

  // Calculate position and width for a booking bar
  const getBookingStyle = (booking: Booking) => {
    const startDate = parseISO(booking.start_time);
    const startHour = startDate.getHours();
    const startMinute = startDate.getMinutes();

    let endHour: number;
    let endMinute: number;

    if (booking.end_time) {
      const endDate = parseISO(booking.end_time);
      endHour = endDate.getHours();
      endMinute = endDate.getMinutes();
    } else {
      const durationMinutes = booking.duration || 30;
      const totalMinutes = startHour * 60 + startMinute + durationMinutes;
      endHour = Math.floor(totalMinutes / 60);
      endMinute = totalMinutes % 60;
    }

    // Calculate percentage position (8:00 = 0%, 18:00 = 100%)
    const totalHours = 10; // 8:00 to 18:00
    const startPercent = ((startHour - 8) * 60 + startMinute) / (totalHours * 60) * 100;
    const endPercent = ((endHour - 8) * 60 + endMinute) / (totalHours * 60) * 100;
    const widthPercent = Math.max(endPercent - startPercent, 2); // Minimum 2% width

    // Add small padding (0.3%) on each side for visual spacing
    const padding = 0.3;

    return {
      left: `${Math.max(0, Math.min(startPercent + padding, 100))}%`,
      width: `${Math.max(Math.min(widthPercent - padding * 2, 100 - startPercent - padding), 1)}%`,
    };
  };

  const getBookingDuration = (booking: Booking) => {
    const start = parseISO(booking.start_time);
    const end = booking.end_time ? parseISO(booking.end_time) : new Date(start.getTime() + (booking.duration || 30) * 60000);
    const durationMinutes = Math.round((end.getTime() - start.getTime()) / 60000);
    const hours = Math.floor(durationMinutes / 60);
    const minutes = durationMinutes % 60;
    if (hours > 0 && minutes > 0) return `${hours}ч ${minutes}мин`;
    if (hours > 0) return `${hours}ч`;
    return `${minutes}мин`;
  };

  return (
    <div style={{
      ...cardStyle,
      marginTop: rv(screenSize, '0.5rem', '0.75rem', '1rem', '1.25rem') as string,
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      minHeight: 0,
    }}>
      {/* Header with navigation */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string,
        flexWrap: 'wrap',
        gap: '0.5rem',
      }}>
        <h3 style={{
          fontSize: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string,
          fontWeight: 600,
          color: '#2d5a87',
          margin: 0,
        }}>
          {isCustomPeriod && dateFilter.startDate && dateFilter.endDate
            ? `Програма: ${format(parseISO(dateFilter.startDate), 'dd MMM', { locale: bg })} - ${format(parseISO(dateFilter.endDate), 'dd MMM yyyy', { locale: bg })}`
            : 'Седмична програма'
          }
        </h3>

        <div style={{ display: 'flex', alignItems: 'center', gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.5rem') as string }}>
          {/* Time period filters */}
          <button
            onClick={onThisWeekClick}
            style={{
              background: !isCustomPeriod && isSameDay(selectedWeekStart, startOfWeek(new Date(), { weekStartsOn: 1 })) ? '#5B9FED' : 'rgba(91, 159, 237, 0.1)',
              color: !isCustomPeriod && isSameDay(selectedWeekStart, startOfWeek(new Date(), { weekStartsOn: 1 })) ? 'white' : '#5B9FED',
              border: 'none',
              borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.5rem') as string,
              padding: rv(screenSize, '0.25rem 0.5rem', '0.375rem 0.625rem', '0.5rem 0.75rem', '0.5rem 0.875rem') as string,
              cursor: 'pointer',
              fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '0.875rem') as string,
              fontWeight: 500,
              transition: 'all 200ms',
            }}
          >
            Тази седмица
          </button>

          {/* Custom period button */}
          <button
            ref={datePickerButtonRef}
            onClick={onDatePickerOpen}
            style={{
              background: isCustomPeriod ? '#5B9FED' : 'rgba(91, 159, 237, 0.1)',
              color: isCustomPeriod ? 'white' : '#5B9FED',
              border: 'none',
              borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.5rem') as string,
              padding: rv(screenSize, '0.25rem 0.5rem', '0.375rem 0.625rem', '0.5rem 0.75rem', '0.5rem 0.875rem') as string,
              cursor: 'pointer',
              fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '0.875rem') as string,
              fontWeight: 500,
              transition: 'all 200ms',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
            }}
          >
            <Calendar style={{
              width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1rem') as string,
              height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1rem') as string,
            }} />
            {isCustomPeriod && dateFilter.startDate && dateFilter.endDate ? (
              `${format(parseISO(dateFilter.startDate), 'dd.MM', { locale: bg })} - ${format(parseISO(dateFilter.endDate), 'dd.MM', { locale: bg })}`
            ) : (
              'Период'
            )}
          </button>

          {/* Period navigation */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <button
              onClick={() => onNavigatePeriod('prev')}
              style={{
                background: 'rgba(91, 159, 237, 0.1)',
                border: 'none',
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.5rem') as string,
                padding: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.5rem') as string,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronLeft style={{
                width: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string,
                height: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string,
                color: '#5B9FED'
              }} />
            </button>
            <span style={{
              fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
              color: '#2d5a87',
              fontWeight: 600,
              minWidth: rv(screenSize, '100px', '120px', '160px', '180px') as string,
              textAlign: 'center',
            }}>
              {isCustomPeriod && dateFilter.startDate && dateFilter.endDate
                ? `${format(parseISO(dateFilter.startDate), 'dd MMM', { locale: bg })} - ${format(parseISO(dateFilter.endDate), 'dd MMM yyyy', { locale: bg })}`
                : `${format(selectedWeekStart, 'dd MMM', { locale: bg })} - ${format(addDays(selectedWeekStart, 6), 'dd MMM yyyy', { locale: bg })}`
              }
            </span>
            <button
              onClick={() => onNavigatePeriod('next')}
              style={{
                background: 'rgba(91, 159, 237, 0.1)',
                border: 'none',
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.5rem') as string,
                padding: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.5rem') as string,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronRight style={{
                width: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string,
                height: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string,
                color: '#5B9FED'
              }} />
            </button>
          </div>

          {/* Download button */}
          <button
            onClick={onDownloadClick}
            style={{
              background: 'rgba(91, 159, 237, 0.1)',
              color: '#5B9FED',
              border: 'none',
              borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.5rem') as string,
              padding: rv(screenSize, '0.25rem 0.5rem', '0.375rem 0.625rem', '0.5rem 0.75rem', '0.5rem 0.875rem') as string,
              cursor: 'pointer',
              fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '0.875rem') as string,
              fontWeight: 500,
              transition: 'all 200ms',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
            }}
          >
            <Download style={{
              width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1rem') as string,
              height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1rem') as string,
            }} />
            Изтегли
          </button>
        </div>
      </div>

      {/* Date Range Picker */}
      {showDatePicker && datePickerButtonRef.current && (
        <AdminDateRangePicker
          screenSize={screenSize}
          dateFilter={dateFilter}
          setDateFilter={onDateFilterChange}
          buttonRect={datePickerButtonRef.current.getBoundingClientRect()}
          onClose={onDatePickerClose}
        />
      )}

      {/* Schedule Grid */}
      <div style={{ overflow: 'auto', flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <div ref={graphRef} style={{ minWidth: '1600px', flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: 'white', padding: '1rem', paddingRight: '1.5rem' }}>
          {/* PDF Title - Sticky on scroll */}
          <div style={{
            fontSize: '1rem',
            fontWeight: 700,
            color: '#2d5a87',
            marginBottom: '1rem',
            textAlign: 'center',
            position: 'sticky',
            top: 0,
            backgroundColor: 'white',
            zIndex: 20,
            paddingTop: '0.5rem',
            paddingBottom: '0.5rem',
          }}>
            Заетост на конферентната зала в период: {weekdaysOnly.length > 0
              ? `${format(weekdaysOnly[0], 'dd.MM.yyyy', { locale: bg })} - ${format(weekdaysOnly[weekdaysOnly.length - 1], 'dd.MM.yyyy', { locale: bg })}`
              : ''
            }
          </div>

          {/* Time header - Sticky on scroll */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: `${rv(screenSize, '50px', '60px', '70px', '80px')} 1fr`,
            marginBottom: '0.75rem',
            position: 'sticky',
            top: '2.5rem',
            backgroundColor: 'white',
            zIndex: 15,
            paddingBottom: '0.5rem',
          }}>
            {/* Empty cell for day column alignment */}
            <div></div>
            <div style={{
              position: 'relative',
              height: '1rem',
            }}>
              {timeSlots.map((time, index) => (
                <div
                  key={time}
                  style={{
                    position: 'absolute',
                    left: `${(index / 10) * 100}%`,
                    transform: 'translateX(-50%)',
                    fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                    color: '#5a7fa0',
                    textAlign: 'center',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {time}
                </div>
              ))}
            </div>
          </div>

          {/* Days rows */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.125rem' }}>
            {weekdaysOnly.map((day) => {
              const dayBookings = getBookingsForDay(day);
              const isTodayDay = isSameDay(day, new Date());

              return (
                <div
                  key={day.toISOString()}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: `${rv(screenSize, '50px', '60px', '70px', '80px')} 1fr`,
                    flex: 1,
                    minHeight: rv(screenSize, '1.5rem', '1.75rem', '2rem', '2.25rem') as string,
                  }}
                >
                  {/* Day label - Sticky on horizontal scroll */}
                  <div style={{
                    fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                    color: isTodayDay ? '#5B9FED' : '#2d5a87',
                    fontWeight: isTodayDay ? 700 : 600,
                    padding: '0.25rem 0.5rem 0.25rem 1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    position: 'sticky',
                    left: 0,
                    backgroundColor: 'white',
                    zIndex: 10,
                    boxShadow: '2px 0 4px rgba(0, 0, 0, 0.05)',
                  }}>
                    <span>{format(day, 'EEE', { locale: bg })}</span>
                    <span style={{ fontSize: '0.8em', opacity: 0.8 }}>{format(day, 'dd.MM')}</span>
                  </div>

                  {/* Timeline */}
                  <div style={{
                    position: 'relative',
                    height: '100%',
                    background: isTodayDay ? 'rgba(91, 159, 237, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                    borderRadius: '0.5rem',
                    border: isTodayDay ? '1px solid rgba(91, 159, 237, 0.2)' : '1px solid rgba(0, 0, 0, 0.05)',
                  }}>
                    {/* Grid lines */}
                    <div style={{
                      position: 'absolute',
                      inset: 0,
                    }}>
                      {Array.from({ length: 11 }, (_, index) => (
                        <div
                          key={index}
                          style={{
                            position: 'absolute',
                            left: `${(index / 10) * 100}%`,
                            top: 0,
                            bottom: 0,
                            borderLeft: index > 0 ? '1px solid rgba(0, 0, 0, 0.08)' : 'none',
                          }}
                        />
                      ))}
                    </div>

                    {/* Booking bars */}
                    {dayBookings.map((booking) => {
                      const style = getBookingStyle(booking);
                      const isHighlighted = highlightedIds.has(booking.id);
                      return (
                        <div
                          key={booking.id}
                          data-booking-bar="true"
                          className={isHighlighted ? 'animate-booking-highlight' : ''}
                          style={{
                            position: 'absolute',
                            top: '4px',
                            bottom: '4px',
                            left: style.left,
                            width: style.width,
                            background: 'linear-gradient(135deg, #5B9FED 0%, #4A8FDD 100%)',
                            borderRadius: '0.25rem',
                            padding: '0.25rem 0.5rem',
                            cursor: 'pointer',
                            transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                            boxShadow: isHighlighted ? '0 0 20px rgba(91, 159, 237, 0.8)' : '0 2px 4px rgba(91, 159, 237, 0.3)',
                            overflow: 'hidden',
                          }}
                          title={`${booking.user_name}\n${format(parseISO(booking.start_time), 'HH:mm')} - ${booking.end_time ? format(parseISO(booking.end_time), 'HH:mm') : ''}`}
                          onClick={() => onBookingClick(booking)}
                          onMouseEnter={(e) => {
                            if (!isHighlighted) {
                              e.currentTarget.style.transform = 'scale(1.02)';
                              e.currentTarget.style.boxShadow = '0 4px 8px rgba(91, 159, 237, 0.4)';
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (!isHighlighted) {
                              e.currentTarget.style.transform = 'scale(1)';
                              e.currentTarget.style.boxShadow = '0 2px 4px rgba(91, 159, 237, 0.3)';
                            }
                          }}
                        >
                          <span
                            data-booking-label="true"
                            style={{
                            fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string,
                            color: 'white',
                            fontWeight: 600,
                            whiteSpace: 'nowrap',
                            display: 'block',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            maxWidth: '100%',
                            paddingRight: '0.25rem',
                          }}>
                            {booking.user_name}
                          </span>
                          <span style={{
                            position: 'absolute',
                            bottom: '2px',
                            right: '4px',
                            fontSize: rv(screenSize, '0.4rem', '0.5rem', '0.625rem', '0.7rem') as string,
                            color: 'rgba(255, 255, 255, 0.9)',
                            fontWeight: 500,
                            whiteSpace: 'nowrap',
                          }}>
                            {getBookingDuration(booking)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
