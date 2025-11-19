'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminStore } from '@/store/adminStore';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export default function AdminLogin() {
  const router = useRouter();
  const { isAuthenticated, setAuth } = useAdminStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/admin/dashboard');
    }
  }, [isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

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
      toast.error(
        error.response?.data?.message || 'Неуспешен вход. Моля, проверете данните си.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12">
      <div className="max-w-xl w-full">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-semibold text-gray-900 mb-4">Confirma Админ</h1>
          <p className="text-lg text-gray-600">
            Влезте, за да управлявате резервации
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12">
          <form className="space-y-8" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="username" className="block text-base font-medium text-gray-700 mb-4">
                Потребителско име
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="appearance-none block w-full px-5 py-4 border border-gray-300 rounded-xl text-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-gray-900 transition"
                placeholder="Въведете потребителско име"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-base font-medium text-gray-700 mb-4">
                Парола
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="appearance-none block w-full px-5 py-4 border border-gray-300 rounded-xl text-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-gray-900 transition"
                placeholder="Въведете парола"
              />
            </div>

            <div className="pt-6">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-5 px-8 border border-transparent rounded-xl text-lg font-medium text-white bg-gray-900 hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-900 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-sm"
              >
                {isLoading ? 'Влизане...' : 'Вход'}
              </button>
            </div>
          </form>

          <div className="mt-10 text-center">
            <p className="text-base text-gray-500">
              По подразбиране: <span className="font-mono font-medium">admin / admin123</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
