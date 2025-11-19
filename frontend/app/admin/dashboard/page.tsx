'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminStore } from '@/store/adminStore';
import { LogOut, Calendar, History } from 'lucide-react';
import { toast } from 'react-hot-toast';
import axios from 'axios';
import BookingsManagement from '@/components/admin/BookingsManagement';
import BookingsHistory from '@/components/admin/BookingsHistory';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

type Tab = 'bookings' | 'history';

export default function AdminDashboard() {
  const router = useRouter();
  const { isAuthenticated, user, token, logout } = useAdminStore();
  const [activeTab, setActiveTab] = useState<Tab>('bookings');

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/admin');
    }
  }, [isAuthenticated, router]);

  const handleLogout = async () => {
    try {
      await axios.post(
        `${API_URL}/admin/logout`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      logout();
      toast.success('Успешно излязохте от профила');
      router.push('/admin');
    } catch (error) {
      logout();
      router.push('/admin');
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex">
      {/* Modern Sidebar */}
      <aside className="w-20 bg-gradient-to-b from-slate-900 to-slate-800 shadow-2xl flex flex-col items-center py-8">
        {/* Spacer */}
        <div className="h-12"></div>

        <nav className="flex-1 flex flex-col items-center gap-4">
          <button
            onClick={() => setActiveTab('bookings')}
            className={`group relative h-14 w-14 rounded-xl flex items-center justify-center transition-all duration-300 ${
              activeTab === 'bookings'
                ? 'bg-white text-slate-900 shadow-lg'
                : 'bg-slate-700/50 hover:bg-slate-700 text-slate-400 hover:text-white'
            }`}
            title="Резервации"
          >
            <Calendar className="h-6 w-6" />
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`group relative h-14 w-14 rounded-xl flex items-center justify-center transition-all duration-300 ${
              activeTab === 'history'
                ? 'bg-white text-slate-900 shadow-lg'
                : 'bg-slate-700/50 hover:bg-slate-700 text-slate-400 hover:text-white'
            }`}
            title="История"
          >
            <History className="h-6 w-6" />
          </button>
        </nav>

        <button
          onClick={handleLogout}
          className="h-14 w-14 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-red-500/20 transition-all duration-300 mb-4"
          title="Изход"
        >
          <LogOut className="h-6 w-6" />
        </button>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Modern Header */}
        <header className="bg-white/80 backdrop-blur-lg border-b border-slate-200/60 px-8 py-5 shadow-sm">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                {activeTab === 'bookings' ? 'Резервации' : 'История'}
              </h1>
              <p className="text-sm text-slate-600 mt-1 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                {user?.name || user?.username}
              </p>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto">
          {activeTab === 'bookings' && <BookingsManagement token={token || ''} />}
          {activeTab === 'history' && <BookingsHistory token={token || ''} />}
        </main>
      </div>
    </div>
  );
}
