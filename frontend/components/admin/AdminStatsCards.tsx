'use client';

import { ScreenSize } from '@/types/admin';
import { rv } from '@/lib/admin-styles';

interface Props {
  screenSize: ScreenSize;
  totalCount: number;
  todayCount: number;
}

export default function AdminStatsCards({ screenSize, totalCount, todayCount }: Props) {
  const cardStyle = {
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
    border: '1px solid rgba(255, 255, 255, 0.4)',
    padding: rv(screenSize, '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem', '1rem 1.25rem') as string,
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: rv(screenSize, '0.375rem', '0.5rem', '0.75rem', '1rem') as string,
        marginBottom: rv(screenSize, '0.375rem', '0.5rem', '0.75rem', '1rem') as string,
        flexShrink: 0,
      }}
    >
      <div style={cardStyle}>
        <p style={{ fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#5a7fa0', margin: 0, fontWeight: 500 }}>
          Общо резервации
        </p>
        <p style={{ fontSize: rv(screenSize, '0.875rem', '1rem', '1.25rem', '1.5rem') as string, fontWeight: 700, color: '#2d5a87', margin: 0 }}>
          {totalCount}
        </p>
      </div>
      <div style={cardStyle}>
        <p style={{ fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#5a7fa0', margin: 0, fontWeight: 500 }}>
          Днес
        </p>
        <p style={{ fontSize: rv(screenSize, '0.875rem', '1rem', '1.25rem', '1.5rem') as string, fontWeight: 700, color: '#2d5a87', margin: 0 }}>
          {todayCount}
        </p>
      </div>
    </div>
  );
}
