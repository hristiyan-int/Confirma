'use client';

import { X, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { UserFormData, ScreenSize } from '@/types/admin';
import { rv } from '@/lib/admin-styles';

interface Props {
  screenSize: ScreenSize;
  isOpen: boolean;
  isEditMode: boolean;
  formData: UserFormData;
  setFormData: (data: UserFormData) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export default function AdminUserModal({
  screenSize,
  isOpen,
  isEditMode,
  formData,
  setFormData,
  onSubmit,
  onClose,
}: Props) {
  const [showPassword, setShowPassword] = useState(false);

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
          maxWidth: rv(screenSize, '100%', '20rem', '24rem', '28rem') as string,
          width: '100%',
          boxShadow: '0 25px 80px rgba(0, 0, 0, 0.25)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: rv(screenSize, '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem', '1rem 1.25rem') as string,
            borderBottom: '1px solid #f1f5f9',
          }}
        >
          <h3 style={{ fontSize: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.25rem') as string, fontWeight: 600, color: '#0f172a', margin: 0 }}>
            {isEditMode ? 'Редактиране на потребител' : 'Нов потребител'}
          </h3>
          <button
            onClick={onClose}
            style={{
              padding: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
              color: '#94a3b8',
              backgroundColor: 'transparent',
              border: 'none',
              borderRadius: '0.25rem',
              cursor: 'pointer',
              transition: 'all 200ms',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#475569';
              e.currentTarget.style.backgroundColor = '#f1f5f9';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#94a3b8';
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <X style={{ width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string }} />
          </button>
        </div>

        <form onSubmit={onSubmit} style={{ padding: rv(screenSize, '0.5rem', '0.75rem', '1rem', '1.25rem') as string }}>
          <div style={{ marginBottom: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string }}>
            <label style={{ display: 'block', fontSize: rv(screenSize, '0.625rem', '0.6875rem', '0.75rem', '0.875rem') as string, fontWeight: 500, color: '#374151', marginBottom: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string }}>
              Потребителско име *
            </label>
            <input
              type="text"
              required
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              style={{
                width: '100%',
                padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                border: '1px solid #e2e8f0',
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                color: '#0f172a',
                boxSizing: 'border-box',
              }}
              placeholder="Въведете потребителско име"
            />
          </div>

          <div style={{ marginBottom: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string }}>
            <label style={{ display: 'block', fontSize: rv(screenSize, '0.625rem', '0.6875rem', '0.75rem', '0.875rem') as string, fontWeight: 500, color: '#374151', marginBottom: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string }}>
              Име *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              style={{
                width: '100%',
                padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                border: '1px solid #e2e8f0',
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                color: '#0f172a',
                boxSizing: 'border-box',
              }}
              placeholder="Въведете име"
            />
          </div>

          <div style={{ marginBottom: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string }}>
            <label style={{ display: 'block', fontSize: rv(screenSize, '0.625rem', '0.6875rem', '0.75rem', '0.875rem') as string, fontWeight: 500, color: '#374151', marginBottom: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string }}>
              Имейл *
            </label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              style={{
                width: '100%',
                padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                border: '1px solid #e2e8f0',
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                color: '#0f172a',
                boxSizing: 'border-box',
              }}
              placeholder="Въведете имейл"
            />
          </div>

          <div style={{ marginBottom: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string }}>
            <label style={{ display: 'block', fontSize: rv(screenSize, '0.625rem', '0.6875rem', '0.75rem', '0.875rem') as string, fontWeight: 500, color: '#374151', marginBottom: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string }}>
              {isEditMode ? 'Нова парола' : 'Парола *'}
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                required={!isEditMode}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                style={{
                  width: '100%',
                  padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                  paddingRight: rv(screenSize, '2rem', '2.25rem', '2.5rem', '2.75rem') as string,
                  border: '1px solid #e2e8f0',
                  borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                  fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                  color: '#0f172a',
                  boxSizing: 'border-box',
                }}
                placeholder={isEditMode ? 'Оставете празно за да запазите текущата' : 'Въведете парола'}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  padding: '0.25rem',
                  color: '#94a3b8',
                  backgroundColor: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {showPassword ? (
                  <EyeOff style={{ width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string }} />
                ) : (
                  <Eye style={{ width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string }} />
                )}
              </button>
            </div>
            {isEditMode ? (
              <p style={{
                fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.625rem', '0.75rem') as string,
                color: '#94a3b8',
                marginTop: rv(screenSize, '0.125rem', '0.1875rem', '0.25rem', '0.375rem') as string,
                margin: 0,
              }}>
                Оставете празно за да запазите текущата парола
              </p>
            ) : (
              <p style={{
                fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.625rem', '0.75rem') as string,
                color: '#94a3b8',
                marginTop: rv(screenSize, '0.125rem', '0.1875rem', '0.25rem', '0.375rem') as string,
                margin: 0,
                lineHeight: 1.4,
              }}>
                Мин. 8 символа, главна и малка буква, цифра и специален символ
              </p>
            )}
          </div>

          <div style={{ display: 'flex', gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string }}>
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
              type="submit"
              style={{
                flex: 1,
                padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                backgroundColor: '#5B9FED',
                color: 'white',
                fontWeight: 500,
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(91, 159, 237, 0.25)',
                transition: 'background-color 200ms',
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#4A8FDC'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#5B9FED'}
            >
              {isEditMode ? 'Обнови' : 'Създай'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
