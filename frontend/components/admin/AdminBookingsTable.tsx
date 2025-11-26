'use client';

import { Calendar, Clock, Edit2, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { bg } from 'date-fns/locale';
import { Booking, ScreenSize } from '@/types/admin';
import { rv } from '@/lib/admin-styles';

interface Props {
  screenSize: ScreenSize;
  bookings: Booking[];
  selectedIds: Set<number>;
  highlightedIds?: Set<number>;
  onToggleSelectAll: () => void;
  onToggleSelect: (id: number) => void;
  onEdit: (booking: Booking) => void;
  onDelete: (id: number) => void;
  onCreate: () => void;
  totalBookings: number;
}

export default function AdminBookingsTable({
  screenSize,
  bookings,
  selectedIds,
  highlightedIds = new Set(),
  onToggleSelectAll,
  onToggleSelect,
  onEdit,
  onDelete,
  onCreate,
  totalBookings,
}: Props) {
  const formatDateTime = (dateTimeString: string) => {
    try {
      return format(parseISO(dateTimeString), 'dd MMM yyyy', { locale: bg });
    } catch {
      return dateTimeString;
    }
  };

  const formatDateTimeWithTime = (dateTimeString: string) => {
    try {
      return format(parseISO(dateTimeString), 'dd MMM yyyy, HH:mm', { locale: bg });
    } catch {
      return dateTimeString;
    }
  };

  const formatTime = (dateTimeString: string) => {
    try {
      return format(parseISO(dateTimeString), 'HH:mm');
    } catch {
      return '';
    }
  };

  const formatTimeRange = (booking: Booking) => {
    const start = formatTime(booking.start_time);
    if (booking.end_time) {
      return `${start} - ${formatTime(booking.end_time)}`;
    }
    const startDate = parseISO(booking.start_time);
    const endDate = new Date(startDate.getTime() + (booking.duration || 30) * 60000);
    return `${start} - ${format(endDate, 'HH:mm')}`;
  };

  if (bookings.length === 0) {
    return (
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: rv(screenSize, '1rem 0.5rem', '1.5rem 0.75rem', '2rem 1rem', '2.5rem 1.5rem') as string,
        textAlign: 'center'
      }}>
        <Calendar style={{
          width: rv(screenSize, '1.25rem', '1.5rem', '2rem', '2.5rem') as string,
          height: rv(screenSize, '1.25rem', '1.5rem', '2rem', '2.5rem') as string,
          color: '#cbd5e1',
          marginBottom: rv(screenSize, '0.375rem', '0.5rem', '0.75rem', '1rem') as string
        }} />
        <p style={{
          color: '#5a7fa0',
          marginBottom: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
          fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string
        }}>
          Няма намерени резервации
        </p>
        {totalBookings === 0 && (
          <button
            onClick={onCreate}
            style={{
              fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
              color: '#5B9FED',
              fontWeight: 500,
              backgroundColor: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
            }}
          >
            Създайте първата резервация
          </button>
        )}
      </div>
    );
  }

  return (
    <div style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.6)' }}>
            <th style={{ textAlign: 'center', padding: rv(screenSize, '0.5rem 0.375rem', '0.625rem 0.5rem', '0.75rem', '1rem') as string, width: rv(screenSize, '30px', '40px', '50px', '60px') as string }}>
              <input
                type="checkbox"
                style={{ width: rv(screenSize, '12px', '14px', '16px', '18px') as string, height: rv(screenSize, '12px', '14px', '16px', '18px') as string, cursor: 'pointer' }}
                checked={bookings.length > 0 && selectedIds.size === bookings.length}
                onChange={onToggleSelectAll}
              />
            </th>
            <th style={{ textAlign: 'left', padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string, fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string, fontWeight: 600, color: '#5a7fa0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Клиент</th>
            <th style={{ textAlign: 'left', padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string, fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string, fontWeight: 600, color: '#5a7fa0', textTransform: 'uppercase', letterSpacing: '0.05em', display: screenSize === 'sm' ? 'none' : 'table-cell' }}>Дата</th>
            <th style={{ textAlign: 'left', padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string, fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string, fontWeight: 600, color: '#5a7fa0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Час</th>
            <th style={{ textAlign: 'left', padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string, fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string, fontWeight: 600, color: '#5a7fa0', textTransform: 'uppercase', letterSpacing: '0.05em', display: (screenSize === 'sm' || screenSize === 'md') ? 'none' : 'table-cell' }}>Създадена</th>
            <th style={{ textAlign: 'right', padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string, fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string, fontWeight: 600, color: '#5a7fa0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Действия</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((booking) => (
            <tr
              key={booking.id}
              className={highlightedIds.has(booking.id) ? 'animate-highlight-fade' : ''}
              style={{
                borderBottom: '1px solid rgba(255, 255, 255, 0.4)',
                backgroundColor: selectedIds.has(booking.id) ? 'rgba(91, 159, 237, 0.1)' : 'transparent',
              }}
              onMouseEnter={(e) => {
                if (!selectedIds.has(booking.id) && !highlightedIds.has(booking.id)) {
                  e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.3)';
                }
              }}
              onMouseLeave={(e) => {
                if (!highlightedIds.has(booking.id)) {
                  e.currentTarget.style.backgroundColor = selectedIds.has(booking.id) ? 'rgba(91, 159, 237, 0.1)' : 'transparent';
                }
              }}
            >
              <td style={{ textAlign: 'center', padding: rv(screenSize, '0.5rem 0.375rem', '0.625rem 0.5rem', '0.75rem', '1rem') as string }}>
                <input
                  type="checkbox"
                  style={{ width: rv(screenSize, '12px', '14px', '16px', '18px') as string, height: rv(screenSize, '12px', '14px', '16px', '18px') as string, cursor: 'pointer' }}
                  checked={selectedIds.has(booking.id)}
                  onChange={() => onToggleSelect(booking.id)}
                />
              </td>
              <td style={{ padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string }}>
                <span style={{ fontSize: rv(screenSize, '0.5625rem', '0.625rem', '0.75rem', '0.875rem') as string, fontWeight: 500, color: '#2d5a87' }}>{booking.user_name}</span>
              </td>
              <td style={{ padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string, fontSize: rv(screenSize, '0.5625rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#4a7099', display: screenSize === 'sm' ? 'none' : 'table-cell' }}>
                {formatDateTime(booking.start_time)}
              </td>
              <td style={{ padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string, fontSize: rv(screenSize, '0.5625rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#4a7099' }}>
                  <Clock style={{ width: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, height: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string }} />
                  {formatTimeRange(booking)}
                </div>
              </td>
              <td style={{ padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string, fontSize: rv(screenSize, '0.5625rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#5a7fa0', display: (screenSize === 'sm' || screenSize === 'md') ? 'none' : 'table-cell' }}>
                {formatDateTimeWithTime(booking.created_at)}
              </td>
              <td style={{ padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string }}>
                  <button
                    onClick={() => onEdit(booking)}
                    style={{
                      padding: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
                      color: '#94a3b8',
                      backgroundColor: 'transparent',
                      border: 'none',
                      borderRadius: '0.25rem',
                      cursor: 'pointer',
                      transition: 'all 200ms',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = '#5B9FED';
                      e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.5)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = '#94a3b8';
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                    title="Редактирай"
                  >
                    <Edit2 style={{ width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string }} />
                  </button>
                  <button
                    onClick={() => onDelete(booking.id)}
                    style={{
                      padding: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
                      color: '#f87171',
                      backgroundColor: 'transparent',
                      border: 'none',
                      borderRadius: '0.25rem',
                      cursor: 'pointer',
                      transition: 'all 200ms',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = '#ef4444';
                      e.currentTarget.style.backgroundColor = 'rgba(254,226,226,0.5)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = '#f87171';
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                    title="Изтрий"
                  >
                    <Trash2 style={{ width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string }} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
