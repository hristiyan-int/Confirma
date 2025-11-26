'use client';

import { useState, useEffect } from 'react';
import { X, Clock, AlertCircle, ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isBefore, isToday, parseISO } from 'date-fns';
import { bg } from 'date-fns/locale';
import { BookingFormData, ScreenSize } from '@/types/admin';
import { rv } from '@/lib/admin-styles';
import { bookingAPI } from '@/lib/api';

interface BookedPeriod {
  start: string;
  end: string;
  userName: string;
}

interface Props {
  screenSize: ScreenSize;
  isOpen: boolean;
  isEditMode: boolean;
  formData: BookingFormData;
  setFormData: (data: BookingFormData) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export default function AdminBookingModal({
  screenSize,
  isOpen,
  isEditMode,
  formData,
  setFormData,
  onSubmit,
  onClose,
}: Props) {
  const [bookedPeriods, setBookedPeriods] = useState<BookedPeriod[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(new Date());

  // Fetch booked periods when date changes
  useEffect(() => {
    if (!isOpen || !formData.date) {
      setBookedPeriods([]);
      return;
    }

    const fetchAvailability = async () => {
      setIsLoading(true);
      try {
        const response = await bookingAPI.getAvailability(formData.date);
        const slots = response.data.slots || [];

        // Group consecutive booked slots into periods
        const periods: BookedPeriod[] = [];
        let currentPeriod: BookedPeriod | null = null;

        for (const slot of slots) {
          const isBooked = slot.status === 'резервиран';
          const userName = slot.booking?.user_name;

          if (isBooked && userName) {
            if (currentPeriod && currentPeriod.userName === userName) {
              const [h, m] = slot.time.split(':').map(Number);
              const endMinutes = h * 60 + m + 30;
              const endH = Math.floor(endMinutes / 60);
              const endM = endMinutes % 60;
              currentPeriod.end = `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`;
            } else {
              if (currentPeriod) periods.push(currentPeriod);
              const [h, m] = slot.time.split(':').map(Number);
              const endMinutes = h * 60 + m + 30;
              const endH = Math.floor(endMinutes / 60);
              const endM = endMinutes % 60;
              currentPeriod = {
                start: slot.time,
                end: `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`,
                userName: userName,
              };
            }
          } else {
            if (currentPeriod) {
              periods.push(currentPeriod);
              currentPeriod = null;
            }
          }
        }
        if (currentPeriod) periods.push(currentPeriod);

        setBookedPeriods(periods);
      } catch (error) {
        console.error('Failed to fetch availability:', error);
        setBookedPeriods([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAvailability();
  }, [isOpen, formData.date]);

  // Reset calendar month when modal opens
  useEffect(() => {
    if (isOpen) {
      setCalendarMonth(formData.date ? parseISO(formData.date) : new Date());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Check if selected time overlaps with booked period
  const hasOverlap = () => {
    if (!formData.start_time || !formData.end_time) return false;
    return bookedPeriods.some(period => {
      return (formData.start_time < period.end && formData.end_time > period.start);
    });
  };

  // Calendar helpers
  const getCalendarDays = (month: Date) => {
    const monthStart = startOfMonth(month);
    const monthEnd = endOfMonth(month);
    const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const firstDayOfWeek = monthStart.getDay();
    const firstDayOffset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
    return { daysInMonth, firstDayOffset };
  };

  const handleDateSelect = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Don't allow past dates or weekends
    if (isBefore(date, today) || date.getDay() === 0 || date.getDay() === 6) {
      return;
    }

    setFormData({ ...formData, date: format(date, 'yyyy-MM-dd') });
    setShowCalendar(false);
  };

  const inputStyle = {
    width: '100%',
    padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
    border: '1px solid #e2e8f0',
    borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
    fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
    color: '#0f172a',
    boxSizing: 'border-box' as const,
    backgroundColor: 'white',
    cursor: 'pointer',
    boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  };

  const labelStyle = {
    display: 'block',
    fontSize: rv(screenSize, '0.625rem', '0.6875rem', '0.75rem', '0.875rem') as string,
    fontWeight: 500,
    color: '#374151',
    marginBottom: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string,
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: rv(screenSize, '0.5rem', '0.75rem', '1rem', '1.25rem') as string,
        zIndex: 50,
      }}
    >
      <div
        className="animate-scale-in"
        style={{
          backgroundColor: 'white',
          borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.75rem', '1rem') as string,
          maxWidth: rv(screenSize, '100%', '22rem', '26rem', '30rem') as string,
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 25px 80px rgba(0, 0, 0, 0.25)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: rv(screenSize, '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem', '1rem 1.25rem') as string,
            borderBottom: '1px solid #f1f5f9',
          }}
        >
          <h3 style={{ fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.25rem') as string, fontWeight: 600, color: '#0f172a', margin: 0 }}>
            {isEditMode ? 'Редактиране на резервация' : 'Нова резервация'}
          </h3>
          <button
            onClick={onClose}
            style={{
              padding: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
              color: '#94a3b8',
              backgroundColor: 'transparent',
              border: 'none',
              borderRadius: '0.25rem',
              cursor: 'pointer',
              transition: 'all 200ms',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#475569';
              e.currentTarget.style.backgroundColor = '#f1f5f9';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#94a3b8';
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <X style={{ width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string }} />
          </button>
        </div>

        <form onSubmit={onSubmit} style={{ padding: rv(screenSize, '0.5rem', '0.75rem', '1rem', '1.25rem') as string }}>
          {/* User Name */}
          <div style={{ marginBottom: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string }}>
            <label style={labelStyle}>Име на клиент</label>
            <input
              type="text"
              required
              value={formData.user_name}
              onChange={(e) => setFormData({ ...formData, user_name: e.target.value })}
              style={{ ...inputStyle, cursor: 'text' }}
              placeholder="Въведете име"
            />
          </div>

          {/* Date with Custom Calendar */}
          <div style={{ marginBottom: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string, position: 'relative' }}>
            <label style={labelStyle}>Дата</label>
            <button
              type="button"
              onClick={() => setShowCalendar(!showCalendar)}
              style={{
                ...inputStyle,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                textAlign: 'left',
              }}
            >
              <span style={{ color: formData.date ? '#0f172a' : '#94a3b8' }}>
                {formData.date
                  ? format(parseISO(formData.date), 'd MMMM yyyy', { locale: bg })
                  : 'Изберете дата'
                }
              </span>
              <Calendar style={{ width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, color: '#64748b' }} />
            </button>

            {/* Calendar Dropdown */}
            {showCalendar && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  width: rv(screenSize, '200px', '220px', '240px', '260px') as string,
                  marginTop: '0.25rem',
                  backgroundColor: 'white',
                  border: '1px solid #e2e8f0',
                  borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.5rem', '0.625rem') as string,
                  boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                  padding: rv(screenSize, '0.5rem', '0.625rem', '0.625rem', '0.75rem') as string,
                  zIndex: 10,
                }}
              >
                {/* Month Navigation */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: rv(screenSize, '0.375rem', '0.5rem', '0.5rem', '0.625rem') as string }}>
                  <button
                    type="button"
                    onClick={() => {
                      const newMonth = new Date(calendarMonth);
                      newMonth.setMonth(newMonth.getMonth() - 1);
                      setCalendarMonth(newMonth);
                    }}
                    style={{
                      padding: '0.25rem',
                      backgroundColor: 'transparent',
                      border: 'none',
                      borderRadius: '0.25rem',
                      cursor: 'pointer',
                      color: '#64748b',
                    }}
                  >
                    <ChevronLeft style={{ width: rv(screenSize, '0.875rem', '0.875rem', '1rem', '1rem') as string, height: rv(screenSize, '0.875rem', '0.875rem', '1rem', '1rem') as string }} />
                  </button>
                  <span style={{ fontSize: rv(screenSize, '0.625rem', '0.6875rem', '0.75rem', '0.8125rem') as string, fontWeight: 600, color: '#0f172a', textTransform: 'capitalize' }}>
                    {format(calendarMonth, 'MMMM yyyy', { locale: bg })}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const newMonth = new Date(calendarMonth);
                      newMonth.setMonth(newMonth.getMonth() + 1);
                      setCalendarMonth(newMonth);
                    }}
                    style={{
                      padding: '0.25rem',
                      backgroundColor: 'transparent',
                      border: 'none',
                      borderRadius: '0.25rem',
                      cursor: 'pointer',
                      color: '#64748b',
                    }}
                  >
                    <ChevronRight style={{ width: rv(screenSize, '0.875rem', '0.875rem', '1rem', '1rem') as string, height: rv(screenSize, '0.875rem', '0.875rem', '1rem', '1rem') as string }} />
                  </button>
                </div>

                {/* Day Labels */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', marginBottom: '0.25rem' }}>
                  {['П', 'В', 'С', 'Ч', 'П', 'С', 'Н'].map((day, i) => (
                    <div key={i} style={{ textAlign: 'center', fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.625rem', '0.625rem') as string, fontWeight: 500, color: '#94a3b8', padding: '0.1875rem' }}>
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' }}>
                  {Array.from({ length: getCalendarDays(calendarMonth).firstDayOffset }).map((_, index) => (
                    <div key={`empty-${index}`} style={{ aspectRatio: '1' }} />
                  ))}

                  {getCalendarDays(calendarMonth).daysInMonth.map((day) => {
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const isPast = isBefore(day, today);
                    const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                    const isDisabled = isPast || isWeekend;
                    const isSelected = formData.date && isSameDay(day, parseISO(formData.date));
                    const isTodayDate = isToday(day);

                    return (
                      <button
                        key={day.toISOString()}
                        type="button"
                        onClick={() => handleDateSelect(day)}
                        disabled={isDisabled}
                        style={{
                          aspectRatio: '1',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.625rem', '0.625rem') as string,
                          fontWeight: 500,
                          borderRadius: '0.25rem',
                          border: 'none',
                          cursor: isDisabled ? 'not-allowed' : 'pointer',
                          backgroundColor: isSelected ? '#5B9FED' : isTodayDate ? '#eff6ff' : 'transparent',
                          color: isSelected ? 'white' : isDisabled ? '#d1d5db' : isTodayDate ? '#1e40af' : '#0f172a',
                          opacity: isDisabled ? 0.5 : 1,
                        }}
                      >
                        {format(day, 'd')}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Booked Periods Display */}
          {formData.date && (
            <div style={{
              marginBottom: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
              padding: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
              backgroundColor: '#f8fafc',
              borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
              border: '1px solid #e2e8f0',
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.375rem',
                marginBottom: '0.375rem',
                fontSize: rv(screenSize, '0.5625rem', '0.625rem', '0.6875rem', '0.75rem') as string,
                fontWeight: 500,
                color: '#64748b',
              }}>
                <Clock style={{ width: '0.75rem', height: '0.75rem' }} />
                Заети часове
              </div>

              {isLoading ? (
                <div style={{
                  fontSize: rv(screenSize, '0.5625rem', '0.625rem', '0.6875rem', '0.75rem') as string,
                  color: '#94a3b8',
                  fontStyle: 'italic',
                }}>
                  Зареждане...
                </div>
              ) : bookedPeriods.length === 0 ? (
                <div style={{
                  fontSize: rv(screenSize, '0.5625rem', '0.625rem', '0.6875rem', '0.75rem') as string,
                  color: '#22c55e',
                  fontWeight: 500,
                }}>
                  Всички часове са свободни
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  {bookedPeriods.map((period, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.25rem 0.5rem',
                        backgroundColor: '#fee2e2',
                        borderRadius: '0.25rem',
                        fontSize: rv(screenSize, '0.5625rem', '0.625rem', '0.6875rem', '0.75rem') as string,
                      }}
                    >
                      <span style={{ color: '#dc2626', fontWeight: 600 }}>
                        {period.start} - {period.end}
                      </span>
                      <span style={{ color: '#991b1b' }}>
                        ({period.userName})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Time Inputs */}
          <div style={{ display: 'flex', gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string, marginBottom: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Старт</label>
              <input
                type="time"
                required
                min="08:30"
                max="17:55"
                value={formData.start_time}
                onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                style={{ ...inputStyle, cursor: 'text' }}
              />
            </div>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Край</label>
              <input
                type="time"
                required
                min={formData.start_time || '08:35'}
                max="18:00"
                value={formData.end_time}
                onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                style={{ ...inputStyle, cursor: 'text' }}
              />
            </div>
          </div>

          {/* Warning if overlapping with booked period */}
          {hasOverlap() && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.375rem',
              padding: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
              backgroundColor: '#fef3c7',
              borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
              border: '1px solid #fcd34d',
              marginBottom: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
              fontSize: rv(screenSize, '0.5625rem', '0.625rem', '0.6875rem', '0.75rem') as string,
              color: '#92400e',
            }}>
              <AlertCircle style={{ width: '0.875rem', height: '0.875rem', flexShrink: 0 }} />
              <span>Избраният период се припокрива със съществуваща резервация</span>
            </div>
          )}

          {/* Buttons */}
          <div style={{ display: 'flex', gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1,
                padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                border: '1px solid #e2e8f0',
                color: '#475569',
                fontWeight: 500,
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                backgroundColor: 'white',
                cursor: 'pointer',
                transition: 'background-color 200ms',
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
            >
              Отказ
            </button>
            <button
              type="submit"
              style={{
                flex: 1,
                padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                backgroundColor: '#5B9FED',
                color: 'white',
                fontWeight: 500,
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(91, 159, 237, 0.25)',
                transition: 'background-color 200ms',
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#4A8FDC'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#5B9FED'}
            >
              {isEditMode ? 'Обнови' : 'Създай'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
