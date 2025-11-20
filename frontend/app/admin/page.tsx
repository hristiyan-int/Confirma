'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAdminStore } from '@/store/adminStore';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { ChevronLeft } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export default function AdminLogin() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, setAuth } = useAdminStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/admin/dashboard');
    }
  }, [isAuthenticated, router]);

  // Show logout success toast if redirected from logout
  useEffect(() => {
    if (searchParams.get('loggedOut') === 'true') {
      toast.success('Успешно излязохте от профила');
      // Clean up the URL
      router.replace('/admin');
    }
  }, [searchParams, router]);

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
        toast.success('Успешен вход!');
        router.push('/admin/dashboard');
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
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-auto bg-[var(--background)]">

      {/* Back button */}
      <button
        onClick={() => router.push('/')}
        style={{
          position: 'absolute',
          top: '1.5rem',
          left: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0.875rem',
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          border: '1px solid rgba(255, 255, 255, 0.6)',
          borderRadius: '1rem',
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
        <ChevronLeft style={{ width: '1.75rem', height: '1.75rem' }} />
      </button>

      {/* Login card */}
      <div className="relative z-10 w-full max-w-md mx-4">
        <div
          className="rounded-3xl shadow-2xl"
          style={{
            backgroundColor: 'white',
            padding: '2.5rem',
          }}
        >
          {/* Header */}
          <div className="text-center" style={{ marginBottom: '2rem' }}>
            <h1
              className="font-bold text-gray-900"
              style={{ fontSize: '2rem', marginBottom: '0.5rem' }}
            >
              Добре дошли
            </h1>
            <p className="text-gray-500" style={{ fontSize: '0.875rem' }}>
              Влезте в акаунта си, за да продължите
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            {/* Username field */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label
                htmlFor="username"
                className="block text-gray-700"
                style={{ fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem' }}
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
                  padding: '0.75rem 1rem',
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.75rem',
                  fontSize: '1rem',
                  color: '#111827',
                  outline: 'none',
                }}
                placeholder="Въведете потребителско име"
              />
            </div>

            {/* Password field */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label
                htmlFor="password"
                className="block text-gray-700"
                style={{ fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem' }}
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
                  padding: '0.75rem 1rem',
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.75rem',
                  fontSize: '1rem',
                  color: '#111827',
                  outline: 'none',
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
                padding: '0.875rem 1rem',
                backgroundColor: '#5B9FED',
                color: 'white',
                fontWeight: 500,
                borderRadius: '0.75rem',
                border: 'none',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                opacity: isLoading ? 0.5 : 1,
                fontSize: '1rem',
              }}
            >
              {isLoading ? 'Влизане...' : 'Вход'}
            </button>
          </form>

          {/* Error message */}
          <div className="text-center" style={{ marginTop: '1.5rem', minHeight: '1.5rem' }}>
            {error && (
              <p className="text-red-500" style={{ fontSize: '0.875rem', fontWeight: 500 }}>
                {error}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
