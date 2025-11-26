'use client';

import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, CalendarCheck, Users, FileText, ChevronLeft, ChevronRight, Plug } from 'lucide-react';
import { ScreenSize } from '@/types/admin';
import { rv } from '@/lib/admin-styles';

export type NavItem = 'dashboard' | 'bookings' | 'users' | 'audit-logs' | 'integrations';

interface Props {
  screenSize: ScreenSize;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

const navItems = [
  { id: 'dashboard' as NavItem, label: 'Табло', icon: LayoutDashboard, path: '/admin/dashboard' },
  { id: 'bookings' as NavItem, label: 'Резервации', icon: CalendarCheck, path: '/admin/bookings' },
  { id: 'users' as NavItem, label: 'Потребители', icon: Users, path: '/admin/users' },
  { id: 'audit-logs' as NavItem, label: 'Одит логове', icon: FileText, path: '/admin/audit-logs' },
  { id: 'integrations' as NavItem, label: 'Интеграции', icon: Plug, path: '/admin/integrations' },
];

export default function AdminSidebar({
  screenSize,
  isCollapsed,
  onToggleCollapse,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const isSmall = screenSize === 'sm';
  const shouldCollapse = isSmall || isCollapsed;

  const getActiveItem = (): NavItem => {
    if (pathname?.includes('/admin/bookings')) return 'bookings';
    if (pathname?.includes('/admin/users')) return 'users';
    if (pathname?.includes('/admin/audit-logs')) return 'audit-logs';
    if (pathname?.includes('/admin/integrations')) return 'integrations';
    return 'dashboard';
  };

  const activeItem = getActiveItem();

  const collapsedWidth = rv(screenSize, '40px', '50px', '60px', '70px') as string;
  const toggleButtonSize = rv(screenSize, '24px', '28px', '32px', '36px') as string;

  return (
    <div style={{ position: 'relative', flexShrink: 0 }}>
      <aside
        style={{
          width: shouldCollapse ? collapsedWidth : rv(screenSize, '40px', '160px', '190px', '210px') as string,
          backgroundColor: '#2d5a87',
          borderRight: '1px solid rgba(255, 255, 255, 0.2)',
          display: 'flex',
          flexDirection: 'column',
          padding: shouldCollapse
            ? rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string
            : rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
          gap: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
          flexShrink: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          transition: 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)',
          height: '100%',
        }}
      >
      {/* Navigation Items */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeItem === item.id;

          return (
            <button
              key={item.id}
              onClick={() => router.push(item.path)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: shouldCollapse ? 0 : rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string,
                padding: shouldCollapse
                  ? rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string
                  : rv(screenSize, '0.625rem 0.75rem', '0.75rem 0.875rem', '0.875rem 1rem', '1rem 1.125rem') as string,
                borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: isActive
                  ? 'rgba(255, 255, 255, 0.25)'
                  : 'transparent',
                color: isActive ? '#ffffff' : 'rgba(255, 255, 255, 0.8)',
                fontWeight: isActive ? 700 : 600,
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                transition: 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)',
                textAlign: 'left',
                width: '100%',
                justifyContent: shouldCollapse ? 'center' : 'flex-start',
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
                  e.currentTarget.style.color = '#ffffff';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = 'rgba(255, 255, 255, 0.8)';
                }
              }}
              title={shouldCollapse ? item.label : undefined}
            >
              <Icon
                style={{
                  width: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string,
                  height: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string,
                  flexShrink: 0,
                }}
              />
              {!shouldCollapse && (
                <span style={{
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}>
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </div>

      </aside>

      {/* Collapse Toggle Button - Circular, centered right, overflowing */}
      {!isSmall && (
        <button
          onClick={onToggleCollapse}
          style={{
            position: 'absolute',
            top: '50%',
            right: `calc(-${toggleButtonSize} / 2)`,
            transform: 'translateY(-50%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: toggleButtonSize,
            height: toggleButtonSize,
            borderRadius: '50%',
            border: '2px solid rgba(255, 255, 255, 0.3)',
            cursor: 'pointer',
            backgroundColor: '#2d5a87',
            color: 'rgba(255, 255, 255, 0.9)',
            transition: 'all 200ms ease',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
            zIndex: 10,
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#3d6a97';
            e.currentTarget.style.color = '#ffffff';
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.5)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.2)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = '#2d5a87';
            e.currentTarget.style.color = 'rgba(255, 255, 255, 0.9)';
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
            e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.15)';
          }}
          title={isCollapsed ? 'Разгъни' : 'Сгъни'}
        >
          {isCollapsed ? (
            <ChevronRight
              style={{
                width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
              }}
            />
          ) : (
            <ChevronLeft
              style={{
                width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
              }}
            />
          )}
        </button>
      )}
    </div>
  );
}
