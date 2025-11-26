'use client';

import { FileText, User, Clock, Globe, Info } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { bg } from 'date-fns/locale';
import { AuditLog, ScreenSize } from '@/types/admin';
import { rv } from '@/lib/admin-styles';

interface Props {
  screenSize: ScreenSize;
  auditLogs: AuditLog[];
  highlightedIds?: Set<number>;
  onLogClick?: (log: AuditLog) => void;
}

const actionColors: Record<string, { bg: string; text: string; label: string }> = {
  create: { bg: 'rgba(34, 197, 94, 0.1)', text: '#16a34a', label: 'Създаване' },
  update: { bg: 'rgba(59, 130, 246, 0.1)', text: '#2563eb', label: 'Обновяване' },
  delete: { bg: 'rgba(239, 68, 68, 0.1)', text: '#dc2626', label: 'Изтриване' },
  login: { bg: 'rgba(168, 85, 247, 0.1)', text: '#9333ea', label: 'Вход' },
  logout: { bg: 'rgba(107, 114, 128, 0.1)', text: '#6b7280', label: 'Изход' },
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

export default function AdminAuditLogsTable({
  screenSize,
  auditLogs,
  highlightedIds = new Set(),
  onLogClick,
}: Props) {
  const formatDateTime = (dateTimeString: string) => {
    try {
      return format(parseISO(dateTimeString), 'dd MMM yyyy, HH:mm:ss', { locale: bg });
    } catch {
      return dateTimeString;
    }
  };

  const getActionStyle = (action: string) => {
    const lowerAction = action.toLowerCase();
    return actionColors[lowerAction] || { bg: 'rgba(107, 114, 128, 0.1)', text: '#6b7280', label: action };
  };

  const getEntityTypeLabel = (entityType: string) => {
    const lowerType = entityType.toLowerCase();
    return entityTypeLabels[lowerType] || entityType;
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

  if (auditLogs.length === 0) {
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
        <FileText style={{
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
          Няма намерени одит логове
        </p>
        <p style={{
          color: '#94a3b8',
          fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string
        }}>
          Логовете ще се появят при извършване на действия в системата
        </p>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.6)' }}>
            <th style={{ textAlign: 'left', padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string, fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string, fontWeight: 600, color: '#5a7fa0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Действие</th>
            <th style={{ textAlign: 'left', padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string, fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string, fontWeight: 600, color: '#5a7fa0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Обект</th>
            <th style={{ textAlign: 'left', padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string, fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string, fontWeight: 600, color: '#5a7fa0', textTransform: 'uppercase', letterSpacing: '0.05em', display: screenSize === 'sm' ? 'none' : 'table-cell' }}>Потребител</th>
            <th style={{ textAlign: 'left', padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string, fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string, fontWeight: 600, color: '#5a7fa0', textTransform: 'uppercase', letterSpacing: '0.05em', display: (screenSize === 'sm' || screenSize === 'md') ? 'none' : 'table-cell' }}>Детайли</th>
            <th style={{ textAlign: 'left', padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string, fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string, fontWeight: 600, color: '#5a7fa0', textTransform: 'uppercase', letterSpacing: '0.05em', display: (screenSize === 'sm' || screenSize === 'md') ? 'none' : 'table-cell' }}>IP адрес</th>
            <th style={{ textAlign: 'left', padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string, fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string, fontWeight: 600, color: '#5a7fa0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Дата</th>
          </tr>
        </thead>
        <tbody>
          {auditLogs.map((log) => {
            const actionStyle = getActionStyle(log.action);

            return (
              <tr
                key={log.id}
                className={highlightedIds.has(log.id) ? 'animate-highlight-fade' : ''}
                style={{
                  borderBottom: '1px solid rgba(255, 255, 255, 0.4)',
                  cursor: onLogClick ? 'pointer' : 'default',
                }}
                onClick={() => onLogClick?.(log)}
                onMouseEnter={(e) => {
                  if (!highlightedIds.has(log.id)) {
                    e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.3)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!highlightedIds.has(log.id)) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }
                }}
              >
                <td style={{ padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string }}>
                  <span style={{
                    display: 'inline-block',
                    padding: rv(screenSize, '0.1875rem 0.375rem', '0.25rem 0.5rem', '0.3125rem 0.625rem', '0.375rem 0.75rem') as string,
                    borderRadius: '0.25rem',
                    fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string,
                    fontWeight: 500,
                    backgroundColor: actionStyle.bg,
                    color: actionStyle.text,
                  }}>
                    {actionStyle.label}
                  </span>
                </td>
                <td style={{ padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.125rem' }}>
                    <span style={{ fontSize: rv(screenSize, '0.5625rem', '0.625rem', '0.75rem', '0.875rem') as string, fontWeight: 500, color: '#2d5a87' }}>
                      {getEntityTypeLabel(log.entity_type)}
                    </span>
                    {log.entity_id && (
                      <span style={{ fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.625rem', '0.75rem') as string, color: '#94a3b8' }}>
                        ID: {log.entity_id}
                      </span>
                    )}
                  </div>
                </td>
                <td style={{ padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string, display: screenSize === 'sm' ? 'none' : 'table-cell' }}>
                  {log.user_name ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string }}>
                      <User style={{ width: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, height: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#5a7fa0' }} />
                      <span style={{ fontSize: rv(screenSize, '0.5625rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#4a7099' }}>
                        {log.user_name}
                      </span>
                    </div>
                  ) : (
                    <span style={{ fontSize: rv(screenSize, '0.5625rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#94a3b8' }}>Система</span>
                  )}
                </td>
                <td style={{ padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string, display: (screenSize === 'sm' || screenSize === 'md') ? 'none' : 'table-cell' }}>
                  {log.details ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string }}>
                      <Info style={{ width: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, height: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#5a7fa0', flexShrink: 0 }} />
                      <span style={{
                        fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string,
                        color: '#4a7099',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        maxWidth: '200px',
                      }} title={translateDetails(log.details)}>
                        {translateDetails(log.details)}
                      </span>
                    </div>
                  ) : (
                    <span style={{ fontSize: rv(screenSize, '0.5625rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#94a3b8' }}>-</span>
                  )}
                </td>
                <td style={{ padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string, display: (screenSize === 'sm' || screenSize === 'md') ? 'none' : 'table-cell' }}>
                  {log.ip_address ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string }}>
                      <Globe style={{ width: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, height: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#5a7fa0' }} />
                      <span style={{ fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string, color: '#4a7099', fontFamily: 'monospace' }}>
                        {log.ip_address}
                      </span>
                    </div>
                  ) : (
                    <span style={{ fontSize: rv(screenSize, '0.5625rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#94a3b8' }}>-</span>
                  )}
                </td>
                <td style={{ padding: rv(screenSize, '0.5rem 0.5rem', '0.625rem 0.625rem', '0.75rem 1rem', '1rem 1.25rem') as string }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string }}>
                    <Clock style={{ width: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, height: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#5a7fa0' }} />
                    <span style={{ fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.6875rem', '0.8125rem') as string, color: '#5a7fa0' }}>
                      {formatDateTime(log.created_at)}
                    </span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
