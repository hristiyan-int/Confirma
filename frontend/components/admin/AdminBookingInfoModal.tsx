'use client';

import { Trash2 } from 'lucide-react';
import { ScreenSize, Booking } from '@/types/admin';
import { rv } from '@/lib/admin-styles';
import { format, parseISO } from 'date-fns';
import { bg } from 'date-fns/locale';

interface Props {
  screenSize: ScreenSize;
  booking: Booking | null;
  isClosing: boolean;
  onClose: () => void;
  onDelete?: (id: number) => void;
}

export default function AdminBookingInfoModal({ screenSize, booking, isClosing, onClose, onDelete }: Props) {
  if (!booking) return null;

  const getDuration = () => {
    const start = parseISO(booking.start_time);
    const end = booking.end_time ? parseISO(booking.end_time) : new Date(start.getTime() + (booking.duration || 30) * 60000);
    const durationMinutes = Math.round((end.getTime() - start.getTime()) / 60000);
    const hours = Math.floor(durationMinutes / 60);
    const minutes = durationMinutes % 60;
    if (hours > 0 && minutes > 0) return `${hours} час${hours > 1 ? 'а' : ''} и ${minutes} минути`;
    if (hours > 0) return `${hours} час${hours > 1 ? 'а' : ''}`;
    return `${minutes} минути`;
  };

  const getEndTime = () => {
    if (booking.end_time) {
      return format(parseISO(booking.end_time), 'HH:mm');
    }
    return '—';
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
        opacity: isClosing ? 0 : 1,
        transition: 'opacity 200ms ease-out',
      }}
      onClick={onClose}
    >
      <div
        className={isClosing ? 'animate-scale-out' : 'animate-scale-in'}
        style={{
          backgroundColor: 'white',
          borderRadius: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
          maxWidth: rv(screenSize, '100%', '20rem', '24rem', '28rem') as string,
          width: '100%',
          boxShadow: '0 25px 80px rgba(0, 0, 0, 0.25)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ padding: rv(screenSize, '1rem', '1.25rem', '1.5rem', '2rem') as string }}>
          <h3 style={{
            fontSize: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string,
            fontWeight: 600,
            color: '#0f172a',
            margin: rv(screenSize, '0 0 0.75rem 0', '0 0 1rem 0', '0 0 1.25rem 0', '0 0 1.5rem 0') as string,
            textAlign: 'center',
          }}>
            Информация за резервация
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string }}>
            <div>
              <span style={{ fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#5a7fa0', fontWeight: 500 }}>Име:</span>
              <p style={{ margin: '0.125rem 0 0', fontSize: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string, color: '#2d5a87', fontWeight: 600 }}>
                {booking.user_name}
              </p>
            </div>

            <div>
              <span style={{ fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#5a7fa0', fontWeight: 500 }}>Дата:</span>
              <p style={{ margin: '0.125rem 0 0', fontSize: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string, color: '#2d5a87', fontWeight: 600 }}>
                {format(parseISO(booking.start_time), 'dd MMMM yyyy', { locale: bg })}
              </p>
            </div>

            <div>
              <span style={{ fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#5a7fa0', fontWeight: 500 }}>Час:</span>
              <p style={{ margin: '0.125rem 0 0', fontSize: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string, color: '#2d5a87', fontWeight: 600 }}>
                {format(parseISO(booking.start_time), 'HH:mm')} - {getEndTime()}
              </p>
            </div>

            <div>
              <span style={{ fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#5a7fa0', fontWeight: 500 }}>Продължителност:</span>
              <p style={{ margin: '0.125rem 0 0', fontSize: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string, color: '#2d5a87', fontWeight: 600 }}>
                {getDuration()}
              </p>
            </div>

            <div>
              <span style={{ fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#5a7fa0', fontWeight: 500 }}>ID на резервация:</span>
              <p style={{ margin: '0.125rem 0 0', fontSize: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string, color: '#2d5a87', fontWeight: 600 }}>
                #{booking.id}
              </p>
            </div>
          </div>

          <div style={{
            display: 'flex',
            gap: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
            marginTop: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string,
          }}>
            <button
              onClick={onClose}
              style={{
                flex: 1,
                padding: rv(screenSize, '0.5rem 0.75rem', '0.625rem 0.875rem', '0.75rem 1rem', '0.875rem 1.25rem') as string,
                backgroundColor: '#5B9FED',
                color: 'white',
                border: 'none',
                borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'background-color 200ms',
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#4A8FDD'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#5B9FED'}
            >
              Затвори
            </button>
            {onDelete && (
              <button
                onClick={() => {
                  onDelete(booking.id);
                  onClose();
                }}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.5rem') as string,
                  padding: rv(screenSize, '0.5rem 0.75rem', '0.625rem 0.875rem', '0.75rem 1rem', '0.875rem 1.25rem') as string,
                  backgroundColor: '#f87171',
                  color: 'white',
                  border: 'none',
                  borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
                  fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'background-color 200ms',
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#ef4444'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#f87171'}
              >
                <Trash2 style={{
                  width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                }} />
                Изтрий
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
