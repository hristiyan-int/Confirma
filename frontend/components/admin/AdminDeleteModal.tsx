'use client';

import { Trash2 } from 'lucide-react';
import { ScreenSize } from '@/types/admin';
import { rv } from '@/lib/admin-styles';

interface Props {
  screenSize: ScreenSize;
  isOpen: boolean;
  count: number;
  onClose: () => void;
  onConfirm: () => void;
  entityType?: 'booking' | 'user' | 'api-key';
}

export default function AdminDeleteModal({ screenSize, isOpen, count, onClose, onConfirm, entityType = 'booking' }: Props) {
  if (!isOpen) return null;

  const isBulk = count > 1;

  const getTitle = () => {
    if (entityType === 'user') {
      return isBulk ? 'Изтриване на потребители' : 'Изтриване на потребител';
    }
    if (entityType === 'api-key') {
      return isBulk ? 'Изтриване на API ключове' : 'Изтриване на API ключ';
    }
    return isBulk ? 'Изтриване на резервации' : 'Изтриване на резервация';
  };

  const getMessage = () => {
    if (entityType === 'user') {
      return isBulk
        ? `Сигурни ли сте, че искате да изтриете ${count} потребител${count === 1 ? '' : 'и'}? Това действие не може да бъде отменено.`
        : 'Сигурни ли сте, че искате да изтриете този потребител? Това действие не може да бъде отменено.';
    }
    if (entityType === 'api-key') {
      return isBulk
        ? `Сигурни ли сте, че искате да изтриете ${count} API ключ${count === 1 ? '' : 'а'}? Това действие не може да бъде отменено.`
        : 'Сигурни ли сте, че искате да изтриете този API ключ? Това действие не може да бъде отменено.';
    }
    return isBulk
      ? `Сигурни ли сте, че искате да изтриете ${count} резервации? Това действие не може да бъде отменено.`
      : 'Сигурни ли сте, че искате да изтриете тази резервация? Това действие не може да бъде отменено.';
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
      onClick={onClose}
    >
      <div
        className="animate-scale-in"
        style={{
          backgroundColor: 'white',
          borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.75rem', '1rem') as string,
          maxWidth: rv(screenSize, '100%', '18rem', '22rem', '26rem') as string,
          width: '100%',
          boxShadow: '0 25px 80px rgba(0, 0, 0, 0.25)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ padding: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string }}>
          {/* Icon */}
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            marginBottom: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
          }}>
            <div style={{
              width: rv(screenSize, '2rem', '2.5rem', '3rem', '3.5rem') as string,
              height: rv(screenSize, '2rem', '2.5rem', '3rem', '3.5rem') as string,
              borderRadius: '50%',
              backgroundColor: 'rgba(248, 113, 113, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Trash2 style={{
                width: rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem') as string,
                height: rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem') as string,
                color: '#f87171',
              }} />
            </div>
          </div>

          {/* Title */}
          <h3 style={{
            fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.25rem') as string,
            fontWeight: 600,
            color: '#0f172a',
            margin: rv(screenSize, '0 0 0.5rem 0', '0 0 0.625rem 0', '0 0 0.75rem 0', '0 0 1rem 0') as string,
            textAlign: 'center',
          }}>
            {getTitle()}
          </h3>

          {/* Message */}
          <p style={{
            fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
            color: '#475569',
            margin: rv(screenSize, '0 0 0.75rem 0', '0 0 1rem 0', '0 0 1.25rem 0', '0 0 1.5rem 0') as string,
            textAlign: 'center',
            lineHeight: 1.5,
          }}>
            {getMessage()}
          </p>

          {/* Buttons */}
          <div style={{ display: 'flex', gap: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string }}>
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
              type="button"
              onClick={onConfirm}
              style={{
                flex: 1,
                padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                backgroundColor: '#f87171',
                color: 'white',
                fontWeight: 500,
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(248, 113, 113, 0.25)',
                transition: 'background-color 200ms',
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#ef4444'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#f87171'}
            >
              Изтрий
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
