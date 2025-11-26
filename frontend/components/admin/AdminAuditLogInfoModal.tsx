'use client';

import { ScreenSize, AuditLog } from '@/types/admin';
import { rv } from '@/lib/admin-styles';
import { format, parseISO } from 'date-fns';
import { bg } from 'date-fns/locale';

interface Props {
  screenSize: ScreenSize;
  auditLog: AuditLog | null;
  isClosing: boolean;
  onClose: () => void;
}

const actionLabels: Record<string, string> = {
  create: 'Създаване',
  update: 'Обновяване',
  delete: 'Изтриване',
  login: 'Вход',
  logout: 'Изход',
};

const entityTypeLabels: Record<string, string> = {
  booking: 'Резервация',
  bookings: 'Резервации',
  user: 'Потребител',
  users: 'Потребители',
  admin: 'Администратор',
  admins: 'Администратори',
  session: 'Сесия',
  sessions: 'Сесии',
  settings: 'Настройки',
  system: 'Система',
};

// Translation patterns for details field
const detailsTranslations: Array<{ pattern: RegExp; replacement: string }> = [
  // User actions
  { pattern: /^Deleted user:\s*/i, replacement: 'Изтрит потребител: ' },
  { pattern: /^Created user:\s*/i, replacement: 'Създаден потребител: ' },
  { pattern: /^Updated user:\s*/i, replacement: 'Обновен потребител: ' },
  { pattern: /^User logged in$/i, replacement: 'Потребителят влезе' },
  { pattern: /^User logged out$/i, replacement: 'Потребителят излезе' },
  { pattern: /^Login successful$/i, replacement: 'Успешен вход' },
  { pattern: /^Logout successful$/i, replacement: 'Успешен изход' },

  // Booking actions
  { pattern: /^Deleted booking for:\s*/i, replacement: 'Изтрита резервация за: ' },
  { pattern: /^Deleted booking:\s*/i, replacement: 'Изтрита резервация: ' },
  { pattern: /^Created booking for:\s*/i, replacement: 'Създадена резервация за: ' },
  { pattern: /^Created booking:\s*/i, replacement: 'Създадена резервация: ' },
  { pattern: /^Updated booking for:\s*/i, replacement: 'Обновена резервация за: ' },
  { pattern: /^Updated booking:\s*/i, replacement: 'Обновена резервация: ' },
  { pattern: /^Booking created$/i, replacement: 'Резервацията е създадена' },
  { pattern: /^Booking updated$/i, replacement: 'Резервацията е обновена' },
  { pattern: /^Booking deleted$/i, replacement: 'Резервацията е изтрита' },

  // Admin actions
  { pattern: /^Admin logged in$/i, replacement: 'Администраторът влезе' },
  { pattern: /^Admin logged out$/i, replacement: 'Администраторът излезе' },
  { pattern: /^Created admin:\s*/i, replacement: 'Създаден администратор: ' },
  { pattern: /^Updated admin:\s*/i, replacement: 'Обновен администратор: ' },
  { pattern: /^Deleted admin:\s*/i, replacement: 'Изтрит администратор: ' },

  // General
  { pattern: /^Created:\s*/i, replacement: 'Създадено: ' },
  { pattern: /^Updated:\s*/i, replacement: 'Обновено: ' },
  { pattern: /^Deleted:\s*/i, replacement: 'Изтрито: ' },
  { pattern: /^Name:\s*/i, replacement: 'Име: ' },
  { pattern: /^Email:\s*/i, replacement: 'Имейл: ' },
  { pattern: /^Username:\s*/i, replacement: 'Потребителско име: ' },
  { pattern: /^Date:\s*/i, replacement: 'Дата: ' },
  { pattern: /^Time:\s*/i, replacement: 'Час: ' },
  { pattern: /^Duration:\s*/i, replacement: 'Продължителност: ' },
];

export default function AdminAuditLogInfoModal({ screenSize, auditLog, isClosing, onClose }: Props) {
  if (!auditLog) return null;

  const getActionLabel = (action: string) => {
    return actionLabels[action.toLowerCase()] || action;
  };

  const getEntityTypeLabel = (entityType: string) => {
    return entityTypeLabels[entityType.toLowerCase()] || entityType;
  };

  const translateDetails = (details: string) => {
    let translated = details;
    for (const { pattern, replacement } of detailsTranslations) {
      if (pattern.test(translated)) {
        translated = translated.replace(pattern, replacement);
        break;
      }
    }
    return translated;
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
          maxWidth: rv(screenSize, '100%', '22rem', '26rem', '30rem') as string,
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
            Детайли на одит лог
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string }}>
            <div>
              <span style={{ fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#5a7fa0', fontWeight: 500 }}>Действие:</span>
              <p style={{ margin: '0.125rem 0 0', fontSize: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string, color: '#2d5a87', fontWeight: 600 }}>
                {getActionLabel(auditLog.action)}
              </p>
            </div>

            <div>
              <span style={{ fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#5a7fa0', fontWeight: 500 }}>Обект:</span>
              <p style={{ margin: '0.125rem 0 0', fontSize: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string, color: '#2d5a87', fontWeight: 600 }}>
                {getEntityTypeLabel(auditLog.entity_type)}
                {auditLog.entity_id && ` (ID: ${auditLog.entity_id})`}
              </p>
            </div>

            <div>
              <span style={{ fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#5a7fa0', fontWeight: 500 }}>Потребител:</span>
              <p style={{ margin: '0.125rem 0 0', fontSize: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string, color: '#2d5a87', fontWeight: 600 }}>
                {auditLog.user_name || 'Система'}
              </p>
            </div>

            <div>
              <span style={{ fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#5a7fa0', fontWeight: 500 }}>Дата и час:</span>
              <p style={{ margin: '0.125rem 0 0', fontSize: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string, color: '#2d5a87', fontWeight: 600 }}>
                {format(parseISO(auditLog.created_at), 'dd MMMM yyyy, HH:mm:ss', { locale: bg })}
              </p>
            </div>

            {auditLog.details && (
              <div>
                <span style={{ fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#5a7fa0', fontWeight: 500 }}>Детайли:</span>
                <p style={{ margin: '0.125rem 0 0', fontSize: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string, color: '#2d5a87', fontWeight: 600, wordBreak: 'break-word' }}>
                  {translateDetails(auditLog.details)}
                </p>
              </div>
            )}

            {auditLog.ip_address && (
              <div>
                <span style={{ fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#5a7fa0', fontWeight: 500 }}>IP адрес:</span>
                <p style={{ margin: '0.125rem 0 0', fontSize: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string, color: '#2d5a87', fontWeight: 600, fontFamily: 'monospace' }}>
                  {auditLog.ip_address}
                </p>
              </div>
            )}

            <div>
              <span style={{ fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#5a7fa0', fontWeight: 500 }}>ID на запис:</span>
              <p style={{ margin: '0.125rem 0 0', fontSize: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string, color: '#2d5a87', fontWeight: 600 }}>
                #{auditLog.id}
              </p>
            </div>
          </div>

          <div style={{
            display: 'flex',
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
          </div>
        </div>
      </div>
    </div>
  );
}
