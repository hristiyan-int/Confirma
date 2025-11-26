'use client';

import { CalendarCheck, Play, BarChart3, Timer } from 'lucide-react';
import { ScreenSize, Booking } from '@/types/admin';
import { rv } from '@/lib/admin-styles';
import { format, parseISO } from 'date-fns';

interface Props {
  screenSize: ScreenSize;
  bookings: Booking[];
  activeBooking: Booking | null;
  upcomingBookings: Booking[];
  utilizationRate: number;
  averageDuration: string;
}

export default function AdminStatsCards({
  screenSize,
  bookings = [],
  activeBooking,
  upcomingBookings = [],
  utilizationRate,
  averageDuration,
}: Props) {
  const cardStyle = {
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
    border: '1px solid rgba(255, 255, 255, 0.4)',
    padding: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
  };

  const getEndTime = (booking: Booking) => {
    if (booking.end_time) {
      return format(parseISO(booking.end_time), 'HH:mm');
    }
    return format(new Date(parseISO(booking.start_time).getTime() + (booking.duration || 30) * 60000), 'HH:mm');
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: rv(screenSize, '1fr', 'repeat(2, 1fr)', 'repeat(4, 1fr)', 'repeat(4, 1fr)') as string,
        gap: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
        marginBottom: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
      }}
    >
      {/* Total Bookings */}
      <div style={{ ...cardStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
          <CalendarCheck style={{ width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, color: '#5B9FED' }} />
          <span style={{ fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#5a7fa0', fontWeight: 500 }}>
            Общо резервации
          </span>
        </div>
        <p style={{ fontSize: rv(screenSize, '1.25rem', '1.5rem', '1.75rem', '2rem') as string, fontWeight: 700, color: '#2d5a87', margin: 0 }}>
          {bookings.length}
        </p>
      </div>

      {/* Active/Next Booking */}
      <div style={{
        ...cardStyle,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: activeBooking ? '#2d5a87' : cardStyle.backgroundColor,
        border: activeBooking ? '1px solid #2d5a87' : cardStyle.border,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
          <Play style={{ width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, color: activeBooking ? 'rgba(255, 255, 255, 0.7)' : '#5B9FED' }} />
          <span style={{ fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string, color: activeBooking ? 'rgba(255, 255, 255, 0.85)' : '#5a7fa0', fontWeight: 500 }}>
            {activeBooking ? 'В момента протича' : 'Следваща резервация'}
          </span>
        </div>
        {activeBooking ? (
          <div style={{ textAlign: 'right' }}>
            <p style={{
              fontSize: rv(screenSize, '1rem', '1.125rem', '1.25rem', '1.5rem') as string,
              fontWeight: 700,
              color: '#ffffff',
              margin: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              maxWidth: rv(screenSize, '5rem', '6rem', '7rem', '8rem') as string,
            }}>
              {activeBooking.user_name}
            </p>
            <p style={{
              fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
              fontWeight: 600,
              color: 'rgba(255, 255, 255, 0.8)',
              margin: 0,
            }}>
              {format(parseISO(activeBooking.start_time), 'HH:mm')} - {getEndTime(activeBooking)}
            </p>
          </div>
        ) : upcomingBookings.length === 0 ? (
          <p style={{ fontSize: rv(screenSize, '1.25rem', '1.5rem', '1.75rem', '2rem') as string, color: '#5a7fa0', margin: 0, fontStyle: 'italic' }}>
            —
          </p>
        ) : (
          <div style={{ textAlign: 'right' }}>
            <p style={{
              fontSize: rv(screenSize, '1rem', '1.125rem', '1.25rem', '1.5rem') as string,
              fontWeight: 700,
              color: '#2d5a87',
              margin: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              maxWidth: rv(screenSize, '5rem', '6rem', '7rem', '8rem') as string,
            }}>
              {upcomingBookings[0].user_name}
            </p>
            <p style={{
              fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
              fontWeight: 600,
              color: '#2d5a87',
              margin: 0,
            }}>
              {format(parseISO(upcomingBookings[0].start_time), 'HH:mm')} - {getEndTime(upcomingBookings[0])}
            </p>
          </div>
        )}
      </div>

      {/* Utilization */}
      <div style={{ ...cardStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
          <BarChart3 style={{ width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, color: '#5B9FED' }} />
          <span style={{ fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#5a7fa0', fontWeight: 500 }}>
            Използваемост днес
          </span>
        </div>
        <p style={{ fontSize: rv(screenSize, '1.25rem', '1.5rem', '1.75rem', '2rem') as string, fontWeight: 700, color: '#2d5a87', margin: 0 }}>
          {utilizationRate}%
        </p>
      </div>

      {/* Average Duration */}
      <div style={{ ...cardStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
          <Timer style={{ width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, color: '#5B9FED' }} />
          <span style={{ fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#5a7fa0', fontWeight: 500 }}>
            Средна продължителност
          </span>
        </div>
        <p style={{ fontSize: rv(screenSize, '1.25rem', '1.5rem', '1.75rem', '2rem') as string, fontWeight: 700, color: '#2d5a87', margin: 0 }}>
          {averageDuration}
        </p>
      </div>
    </div>
  );
}
