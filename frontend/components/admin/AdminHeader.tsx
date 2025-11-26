'use client';

import { LogOut } from 'lucide-react';
import { ScreenSize } from '@/types/admin';
import { rv } from '@/lib/admin-styles';

interface Props {
  screenSize: ScreenSize;
  onLogoutClick: () => void;
}

export default function AdminHeader({ screenSize, onLogoutClick }: Props) {
  return (
    <header
      style={{
        backgroundColor: '#052a57',
        borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
      }}
    >
      <div style={{ width: '100%', padding: rv(screenSize, '0 0.5rem', '0 0.75rem', '0 1.5rem', '0 2rem') as string }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            height: rv(screenSize, '2rem', '2.5rem', '3rem', '3.5rem') as string,
          }}
        >
          <h1 style={{ fontSize: rv(screenSize, '0.75rem', '0.875rem', '1.125rem', '1.5rem') as string, fontWeight: 700, color: '#ffffff', margin: 0 }}>
            Админ панел
          </h1>

          <button
            onClick={onLogoutClick}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
              padding: rv(screenSize, '0.25rem 0.5rem', '0.375rem 0.625rem', '0.5rem 0.75rem', '0.625rem 1rem') as string,
              borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
              color: 'rgba(255, 255, 255, 0.9)',
              backgroundColor: 'transparent',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 200ms',
              fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
              fontWeight: 500,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.15)';
              e.currentTarget.style.color = '#ffffff';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
              e.currentTarget.style.color = 'rgba(255, 255, 255, 0.9)';
            }}
          >
            <LogOut style={{ width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string }} />
            <span style={{ display: screenSize === 'sm' ? 'none' : 'inline' }}>Изход</span>
          </button>
        </div>
      </div>
    </header>
  );
}
