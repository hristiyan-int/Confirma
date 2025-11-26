'use client';

import { useState, useEffect, useLayoutEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAdminStore } from '@/store/adminStore';
import { rv } from '@/lib/admin-styles';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { ChevronLeft } from 'lucide-react';
import { ScreenSize } from '@/types/admin';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export default function AdminLogin() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, hasHydrated, setAuth } = useAdminStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Get the redirect URL from query params (set by protected pages)
  const redirectUrl = searchParams.get('redirect') || '/admin/dashboard';

  // Responsive screen size detection
  const [screenSize, setScreenSize] = useState<ScreenSize>('md');

  useLayoutEffect(() => {
    const getScreenSize = (): ScreenSize => {
      const width = window.innerWidth;
      if (width >= 1280) return 'xl';
      if (width >= 1024) return 'lg';
      if (width >= 768) return 'md';
      return 'sm';
    };

    const updateScreenSize = () => {
      setScreenSize(getScreenSize());
    };

    updateScreenSize();
    window.addEventListener('resize', updateScreenSize);
    return () => window.removeEventListener('resize', updateScreenSize);
  }, []);

  // Wait for hydration before checking auth state
  useEffect(() => {
    if (hasHydrated && isAuthenticated) {
      router.push(redirectUrl);
    }
  }, [hasHydrated, isAuthenticated, router, redirectUrl]);

  // Show logout success toast if redirected from logout
  useEffect(() => {
    if (searchParams.get('loggedOut') === 'true') {
      toast.success('Успешно излязохте от профила');
      // Clean up the URL but preserve redirect if present
      const newUrl = redirectUrl !== '/admin/dashboard' ? `/admin?redirect=${encodeURIComponent(redirectUrl)}` : '/admin';
      router.replace(newUrl);
    }
  }, [searchParams, router, redirectUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const response = await axios.post(`${API_URL}/admin/login`, {
        username,
        password,
      });

      if (response.data.success) {
        setAuth(response.data.token, response.data.user);
        router.push(redirectUrl);
      }
    } catch (error: any) {
      // Translate common error messages to Bulgarian
      const apiMessage = error.response?.data?.message?.toLowerCase() || '';
      let errorMessage = 'Неуспешен вход. Моля, проверете данните си.';

      if (apiMessage.includes('invalid credentials') || apiMessage.includes('invalid username or password')) {
        errorMessage = 'Невалидно потребителско име или парола';
      } else if (apiMessage.includes('user not found') || apiMessage.includes('username not found')) {
        errorMessage = 'Потребителят не е намерен';
      } else if (apiMessage.includes('incorrect password') || apiMessage.includes('wrong password')) {
        errorMessage = 'Грешна парола';
      } else if (apiMessage.includes('account locked') || apiMessage.includes('too many attempts')) {
        errorMessage = 'Акаунтът е заключен. Опитайте по-късно';
      } else if (apiMessage.includes('network') || apiMessage.includes('connection')) {
        errorMessage = 'Грешка в мрежата. Проверете връзката си';
      } else if (error.code === 'ERR_NETWORK') {
        errorMessage = 'Няма връзка със сървъра';
      }

      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      suppressHydrationWarning
      style={{
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'auto',
        background: 'linear-gradient(to bottom right, #C5DFF8, #D6E9F5, #E8F3F8)',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      }}
    >

      {/* Back button */}
      <button
        onClick={() => router.push('/')}
        style={{
          position: 'absolute',
          top: rv(screenSize, '0.5rem', '0.75rem', '1rem', '1.25rem') as string,
          left: rv(screenSize, '0.5rem', '0.75rem', '1rem', '1.25rem') as string,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          border: '1px solid rgba(255, 255, 255, 0.6)',
          borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
          color: '#5B9FED',
          cursor: 'pointer',
          transition: 'all 200ms',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 1)';
          e.currentTarget.style.color = '#4A8FDC';
          e.currentTarget.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.12)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.9)';
          e.currentTarget.style.color = '#5B9FED';
          e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.08)';
        }}
      >
        <ChevronLeft style={{ width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string }} />
      </button>

      {/* Login card */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          maxWidth: rv(screenSize, '100%', '18rem', '22rem', '26rem') as string,
          margin: rv(screenSize, '0 0.5rem', '0 0.75rem', '0 1rem', '0 1.25rem') as string,
        }}
      >
        <div
          style={{
            backgroundColor: 'white',
            borderRadius: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string,
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            padding: rv(screenSize, '0.75rem', '1.25rem', '1.75rem', '2.25rem') as string,
          }}
        >
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string }}>
            <h1
              style={{
                fontWeight: 700,
                color: '#111827',
                fontSize: rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem') as string,
                marginBottom: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string,
              }}
            >
              Добре дошли
            </h1>
            <p style={{ color: '#6b7280', fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string }}>
              Влезте в акаунта си, за да продължите
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            {/* Username field */}
            <div style={{ marginBottom: rv(screenSize, '0.5rem', '0.75rem', '1rem', '1.25rem') as string }}>
              <label
                htmlFor="username"
                style={{
                  display: 'block',
                  color: '#374151',
                  fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string,
                  fontWeight: 500,
                  marginBottom: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string,
                }}
              >
                Потребителско име
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                style={{
                  width: '100%',
                  padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                  fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                  color: '#111827',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
                placeholder="Въведете потребителско име"
              />
            </div>

            {/* Password field */}
            <div style={{ marginBottom: rv(screenSize, '0.5rem', '0.75rem', '1rem', '1.25rem') as string }}>
              <label
                htmlFor="password"
                style={{
                  display: 'block',
                  color: '#374151',
                  fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string,
                  fontWeight: 500,
                  marginBottom: rv(screenSize, '0.25rem', '0.3125rem', '0.375rem', '0.5rem') as string,
                }}
              >
                Парола
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                  fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                  color: '#111827',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
                placeholder="Въведете парола"
              />
            </div>

            {/* Submit button */}
            <button
              type="submit"
              disabled={isLoading}
              style={{
                width: '100%',
                padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                backgroundColor: '#5B9FED',
                color: 'white',
                fontWeight: 500,
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                border: 'none',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                opacity: isLoading ? 0.5 : 1,
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                boxShadow: '0 4px 12px rgba(91, 159, 237, 0.25)',
                transition: 'background-color 200ms',
              }}
              onMouseEnter={(e) => {
                if (!isLoading) e.currentTarget.style.backgroundColor = '#4A8FDC';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#5B9FED';
              }}
            >
              {isLoading ? 'Влизане...' : 'Вход'}
            </button>
          </form>

          {/* Error message */}
          <div style={{ textAlign: 'center', marginTop: rv(screenSize, '0.5rem', '0.75rem', '1rem', '1.25rem') as string, minHeight: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string }}>
            {error && (
              <p style={{ color: '#ef4444', fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string, fontWeight: 500 }}>
                {error}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
