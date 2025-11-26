'use client';

import { gradientBg } from '@/lib/admin-styles';

export default function Loading() {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: gradientBg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      }}
    >
      <div
        className="loading-spinner"
        style={{
          width: '2rem',
          height: '2rem',
          border: '2px solid rgba(91, 159, 237, 0.2)',
          borderTopColor: '#5B9FED',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }}
      />
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (min-width: 1024px) {
          .loading-spinner { width: 3rem !important; height: 3rem !important; border-width: 3px !important; }
        }
        @media (min-width: 1440px) {
          .loading-spinner { width: 4rem !important; height: 4rem !important; border-width: 4px !important; }
        }
      `}</style>
    </div>
  );
}
