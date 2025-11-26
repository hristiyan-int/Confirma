'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { format, parseISO, isToday, isAfter, isBefore, isSameDay, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { bg } from 'date-fns/locale';
import { createPortal } from 'react-dom';
import { ScreenSize, DateFilter } from '@/types/admin';
import { rv } from '@/lib/admin-styles';

interface Props {
  screenSize: ScreenSize;
  dateFilter: DateFilter;
  setDateFilter: (filter: DateFilter) => void;
  buttonRect: DOMRect;
  onClose: () => void;
}

export default function AdminDateRangePicker({
  screenSize,
  dateFilter,
  setDateFilter,
  buttonRect,
  onClose,
}: Props) {
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [selectingDate, setSelectingDate] = useState<'start' | 'end'>('start');

  const getCalendarDays = (month: Date) => {
    const monthStart = startOfMonth(month);
    const monthEnd = endOfMonth(month);
    const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const firstDayOfWeek = monthStart.getDay();
    const firstDayOffset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
    return { daysInMonth, firstDayOffset };
  };

  const handleDateSelect = (date: Date) => {
    const formattedDate = format(date, 'yyyy-MM-dd');

    if (selectingDate === 'start') {
      if (dateFilter.endDate && isAfter(date, parseISO(dateFilter.endDate))) {
        setDateFilter({ startDate: formattedDate, endDate: '' });
      } else {
        setDateFilter({ ...dateFilter, startDate: formattedDate });
      }
      setSelectingDate('end');
    } else {
      if (dateFilter.startDate && isBefore(date, parseISO(dateFilter.startDate))) {
        setDateFilter({ startDate: formattedDate, endDate: dateFilter.startDate });
      } else {
        setDateFilter({ ...dateFilter, endDate: formattedDate });
      }
      onClose();
      setSelectingDate('start');
    }
  };

  const isInRange = (date: Date) => {
    if (!dateFilter.startDate || !dateFilter.endDate) return false;
    const start = parseISO(dateFilter.startDate);
    const end = parseISO(dateFilter.endDate);
    return isAfter(date, start) && isBefore(date, end);
  };

  return createPortal(
    <>
      <div
        style={{ position: 'fixed', inset: 0, zIndex: 9998 }}
        onClick={() => {
          onClose();
          setSelectingDate('start');
        }}
      />
      <div
        className="animate-scale-in"
        style={{
          position: 'fixed',
          zIndex: 9999,
          top: `${buttonRect.bottom + 4}px`,
          left: `${Math.max(8, Math.min(buttonRect.left, window.innerWidth - (screenSize === 'xl' ? 308 : screenSize === 'lg' ? 258 : 208)))}px`,
          backgroundColor: 'white',
          border: '1px solid #e2e8f0',
          borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
          boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
          padding: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
          width: rv(screenSize, '180px', '200px', '250px', '300px') as string,
        }}
      >
        {/* Selection indicator */}
        <div style={{
          display: 'flex',
          gap: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string,
          marginBottom: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
          padding: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string,
          backgroundColor: '#f8fafc',
          borderRadius: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string,
        }}>
          <button
            onClick={() => setSelectingDate('start')}
            style={{
              flex: 1,
              padding: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string,
              fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.625rem', '0.75rem') as string,
              fontWeight: 500,
              borderRadius: rv(screenSize, '0.1875rem', '0.25rem', '0.3125rem', '0.375rem') as string,
              border: 'none',
              cursor: 'pointer',
              backgroundColor: selectingDate === 'start' ? '#5B9FED' : 'transparent',
              color: selectingDate === 'start' ? 'white' : '#64748b',
            }}
          >
            От: {dateFilter.startDate ? format(parseISO(dateFilter.startDate), 'dd MMM', { locale: bg }) : '—'}
          </button>
          <button
            onClick={() => setSelectingDate('end')}
            style={{
              flex: 1,
              padding: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string,
              fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.625rem', '0.75rem') as string,
              fontWeight: 500,
              borderRadius: rv(screenSize, '0.1875rem', '0.25rem', '0.3125rem', '0.375rem') as string,
              border: 'none',
              cursor: 'pointer',
              backgroundColor: selectingDate === 'end' ? '#5B9FED' : 'transparent',
              color: selectingDate === 'end' ? 'white' : '#64748b',
            }}
          >
            До: {dateFilter.endDate ? format(parseISO(dateFilter.endDate), 'dd MMM', { locale: bg }) : '—'}
          </button>
        </div>

        {/* Month Navigation */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string }}>
          <button
            onClick={() => {
              const newMonth = new Date(calendarMonth);
              newMonth.setMonth(newMonth.getMonth() - 1);
              setCalendarMonth(newMonth);
            }}
            style={{
              padding: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string,
              backgroundColor: 'transparent',
              border: 'none',
              borderRadius: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string,
              cursor: 'pointer',
              color: '#64748b',
            }}
          >
            <ChevronLeft style={{ width: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, height: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string }} />
          </button>
          <span style={{ fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string, fontWeight: 600, color: '#0f172a', textTransform: 'capitalize' }}>
            {format(calendarMonth, 'MMMM yyyy', { locale: bg })}
          </span>
          <button
            onClick={() => {
              const newMonth = new Date(calendarMonth);
              newMonth.setMonth(newMonth.getMonth() + 1);
              setCalendarMonth(newMonth);
            }}
            style={{
              padding: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string,
              backgroundColor: 'transparent',
              border: 'none',
              borderRadius: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string,
              cursor: 'pointer',
              color: '#64748b',
            }}
          >
            <ChevronRight style={{ width: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, height: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string }} />
          </button>
        </div>

        {/* Day Labels */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: rv(screenSize, '1px', '2px', '3px', '4px') as string, marginBottom: rv(screenSize, '0.1875rem', '0.25rem', '0.375rem', '0.5rem') as string }}>
          {['П', 'В', 'С', 'Ч', 'П', 'С', 'Н'].map((day, i) => (
            <div key={i} style={{ textAlign: 'center', fontSize: rv(screenSize, '0.4375rem', '0.5rem', '0.5625rem', '0.6875rem') as string, fontWeight: 500, color: '#94a3b8', padding: rv(screenSize, '0.0625rem', '0.125rem', '0.1875rem', '0.25rem') as string }}>
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: rv(screenSize, '1px', '2px', '3px', '4px') as string }}>
          {Array.from({ length: getCalendarDays(calendarMonth).firstDayOffset }).map((_, index) => (
            <div key={`empty-${index}`} style={{ aspectRatio: '1' }} />
          ))}

          {getCalendarDays(calendarMonth).daysInMonth.map((day) => {
            const isStartDate = dateFilter.startDate && isSameDay(day, parseISO(dateFilter.startDate));
            const isEndDate = dateFilter.endDate && isSameDay(day, parseISO(dateFilter.endDate));
            const isSelected = isStartDate || isEndDate;
            const inRange = isInRange(day);
            const isTodayDate = isToday(day);

            return (
              <button
                key={day.toISOString()}
                onClick={() => handleDateSelect(day)}
                style={{
                  aspectRatio: '1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: rv(screenSize, '0.4375rem', '0.5rem', '0.5625rem', '0.6875rem') as string,
                  fontWeight: 500,
                  borderRadius: isStartDate ? rv(screenSize, '0.1875rem 0 0 0.1875rem', '0.25rem 0 0 0.25rem', '0.3125rem 0 0 0.3125rem', '0.375rem 0 0 0.375rem') as string : isEndDate ? rv(screenSize, '0 0.1875rem 0.1875rem 0', '0 0.25rem 0.25rem 0', '0 0.3125rem 0.3125rem 0', '0 0.375rem 0.375rem 0') as string : inRange ? '0' : rv(screenSize, '0.1875rem', '0.25rem', '0.3125rem', '0.375rem') as string,
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: isSelected ? '#5B9FED' : inRange ? 'rgba(91, 159, 237, 0.15)' : isTodayDate ? '#eff6ff' : 'transparent',
                  color: isSelected ? 'white' : inRange ? '#1e40af' : isTodayDate ? '#1e40af' : '#0f172a',
                }}
              >
                {format(day, 'd')}
              </button>
            );
          })}
        </div>

        {/* Clear button */}
        {(dateFilter.startDate || dateFilter.endDate) && (
          <button
            onClick={() => {
              setDateFilter({ startDate: '', endDate: '' });
              setSelectingDate('start');
            }}
            style={{
              width: '100%',
              marginTop: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
              padding: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
              fontSize: rv(screenSize, '0.4375rem', '0.5rem', '0.5625rem', '0.6875rem') as string,
              color: '#64748b',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string,
              cursor: 'pointer',
            }}
          >
            Изчисти
          </button>
        )}
      </div>
    </>,
    document.body
  );
}
