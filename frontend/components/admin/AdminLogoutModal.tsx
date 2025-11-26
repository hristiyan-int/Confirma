'use client';

import { ScreenSize } from '@/types/admin';
import { rv } from '@/lib/admin-styles';

interface Props {
  screenSize: ScreenSize;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function AdminLogoutModal({ screenSize, isOpen, onClose, onConfirm }: Props) {
  if (!isOpen) return null;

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
          maxWidth: rv(screenSize, '100%', '16rem', '20rem', '24rem') as string,
          width: '100%',
          boxShadow: '0 25px 80px rgba(0, 0, 0, 0.25)',
        }}
      >
        <div style={{ padding: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string }}>
          <h3 style={{ fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.25rem') as string, fontWeight: 600, color: '#0f172a', margin: rv(screenSize, '0 0 0.5rem 0', '0 0 0.625rem 0', '0 0 0.75rem 0', '0 0 1rem 0') as string, textAlign: 'center' }}>
            Изход
          </h3>
          <p style={{ fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#475569', margin: rv(screenSize, '0 0 0.75rem 0', '0 0 1rem 0', '0 0 1.25rem 0', '0 0 1.5rem 0') as string, textAlign: 'center' }}>
            Сигурни ли сте, че искате да излезете?
          </p>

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
              Изход
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
