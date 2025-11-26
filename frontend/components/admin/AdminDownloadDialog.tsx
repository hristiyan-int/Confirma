'use client';

import { X, FileSpreadsheet, FileText } from 'lucide-react';
import { ScreenSize } from '@/types/admin';
import { rv } from '@/lib/admin-styles';

interface Props {
  screenSize: ScreenSize;
  isOpen: boolean;
  isExporting: boolean;
  periodText: string;
  onClose: () => void;
  onExportExcel: () => void;
  onExportPDF: () => void;
}

export default function AdminDownloadDialog({
  screenSize,
  isOpen,
  isExporting,
  periodText,
  onClose,
  onExportExcel,
  onExportPDF,
}: Props) {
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
      onClick={() => !isExporting && onClose()}
    >
      <div
        className="animate-scale-in"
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
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string }}>
            <h3 style={{
              fontSize: rv(screenSize, '0.875rem', '1rem', '1.125rem', '1.25rem') as string,
              fontWeight: 600,
              color: '#0f172a',
              margin: 0,
            }}>
              Изтегляне на програма
            </h3>
            <button
              onClick={() => !isExporting && onClose()}
              disabled={isExporting}
              style={{
                background: 'none',
                border: 'none',
                cursor: isExporting ? 'not-allowed' : 'pointer',
                padding: '0.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: isExporting ? 0.5 : 1,
              }}
            >
              <X style={{ width: '1.25rem', height: '1.25rem', color: '#64748b' }} />
            </button>
          </div>

          {/* Period info */}
          <p style={{
            fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
            color: '#5a7fa0',
            margin: `0 0 ${rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem')}`,
            textAlign: 'center',
          }}>
            {periodText}
          </p>

          {/* Format buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string }}>
            <button
              onClick={onExportExcel}
              disabled={isExporting}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
                padding: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.25rem') as string,
                backgroundColor: isExporting ? 'rgba(16, 185, 129, 0.3)' : 'rgba(16, 185, 129, 0.1)',
                border: '2px solid rgba(16, 185, 129, 0.3)',
                borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
                cursor: isExporting ? 'not-allowed' : 'pointer',
                transition: 'all 200ms',
                width: '100%',
              }}
            >
              <FileSpreadsheet style={{
                width: rv(screenSize, '1.25rem', '1.5rem', '1.75rem', '2rem') as string,
                height: rv(screenSize, '1.25rem', '1.5rem', '1.75rem', '2rem') as string,
                color: '#10b981',
              }} />
              <div style={{ textAlign: 'left' }}>
                <p style={{
                  fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  fontWeight: 600,
                  color: '#059669',
                  margin: 0,
                }}>
                  Excel (.xlsx)
                </p>
                <p style={{
                  fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string,
                  color: '#5a7fa0',
                  margin: '0.125rem 0 0',
                }}>
                  Таблица с резервации
                </p>
              </div>
            </button>

            <button
              onClick={onExportPDF}
              disabled={isExporting}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
                padding: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.25rem') as string,
                backgroundColor: isExporting ? 'rgba(239, 68, 68, 0.3)' : 'rgba(239, 68, 68, 0.1)',
                border: '2px solid rgba(239, 68, 68, 0.3)',
                borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
                cursor: isExporting ? 'not-allowed' : 'pointer',
                transition: 'all 200ms',
                width: '100%',
              }}
            >
              <FileText style={{
                width: rv(screenSize, '1.25rem', '1.5rem', '1.75rem', '2rem') as string,
                height: rv(screenSize, '1.25rem', '1.5rem', '1.75rem', '2rem') as string,
                color: '#ef4444',
              }} />
              <div style={{ textAlign: 'left' }}>
                <p style={{
                  fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  fontWeight: 600,
                  color: '#dc2626',
                  margin: 0,
                }}>
                  PDF
                </p>
                <p style={{
                  fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string,
                  color: '#5a7fa0',
                  margin: '0.125rem 0 0',
                }}>
                  Визуална графика
                </p>
              </div>
            </button>
          </div>

          {/* Loading indicator */}
          {isExporting && (
            <p style={{
              fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
              color: '#5B9FED',
              margin: `${rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem')} 0 0`,
              textAlign: 'center',
            }}>
              Изтегляне...
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
