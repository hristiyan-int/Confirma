'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminStore } from '@/store/adminStore';
import { Plus, X, Clock, Calendar, Edit2, Trash2, Search, ChevronDown, LogOut } from 'lucide-react';
import { toast } from 'react-hot-toast';
import axios from 'axios';
import { format, parseISO, isToday, isAfter, isBefore, startOfDay, endOfDay } from 'date-fns';
import { bg } from 'date-fns/locale';
import { useSSEMultiple } from '@/hooks/useSSE';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

interface Booking {
  id: number;
  start_time: string;
  end_time?: string;
  duration?: number;
  user_name: string;
  created_at: string;
}

interface BookingFormData {
  date: string;
  start_time: string;
  end_time: string;
  user_name: string;
}

type SortOption = 'date_desc' | 'date_asc' | 'name_asc' | 'name_desc';

export default function AdminDashboard() {
  const router = useRouter();
  const { isAuthenticated, token, logout } = useAdminStore();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [formData, setFormData] = useState<BookingFormData>({
    date: '',
    start_time: '',
    end_time: '',
    user_name: '',
  });

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState({ startDate: '', endDate: '' });
  const [sortBy, setSortBy] = useState<SortOption>('date_desc');
  const [showAllBookings, setShowAllBookings] = useState(false);

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Logout confirmation modal
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  // Refs for SSE debouncing and fetch guarding
  const fetchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isFetchingRef = useRef<boolean>(false);

  // Session timeout - auto logout after 15 minutes of inactivity
  const SESSION_TIMEOUT = 15 * 60 * 1000; // 15 minutes in milliseconds
  const sessionTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const resetSessionTimeout = useCallback(() => {
    if (sessionTimeoutRef.current) {
      clearTimeout(sessionTimeoutRef.current);
    }
    sessionTimeoutRef.current = setTimeout(() => {
      logout();
      toast.error('Сесията изтече поради неактивност');
      router.push('/admin');
    }, SESSION_TIMEOUT);
  }, [logout, router]);

  // Set up activity listeners for session management
  useEffect(() => {
    if (!isAuthenticated) return;

    const activityEvents = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];

    const handleActivity = () => {
      resetSessionTimeout();
    };

    // Add event listeners
    activityEvents.forEach(event => {
      document.addEventListener(event, handleActivity, { passive: true });
    });

    // Start initial timeout
    resetSessionTimeout();

    // Cleanup
    return () => {
      activityEvents.forEach(event => {
        document.removeEventListener(event, handleActivity);
      });
      if (sessionTimeoutRef.current) {
        clearTimeout(sessionTimeoutRef.current);
      }
    };
  }, [isAuthenticated, resetSessionTimeout]);

  const fetchBookings = useCallback(async () => {
    // Get current token from store to avoid dependency on token
    const currentToken = useAdminStore.getState().token;
    const currentIsAuthenticated = useAdminStore.getState().isAuthenticated;

    if (!currentIsAuthenticated || !currentToken || isFetchingRef.current) {
      return;
    }

    isFetchingRef.current = true;
    setIsLoading(true);
    try {
      const response = await axios.get(`${API_URL}/admin/bookings`, {
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      setBookings(response.data.data || []);
    } catch (error: any) {
      toast.error('Грешка при зареждане на резервациите');
    } finally {
      setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, []); // No dependencies - uses store directly

  // Debounced reload for SSE events - prevents multiple rapid API calls
  const debouncedFetchBookings = useCallback(() => {
    // Skip if already fetching
    if (isFetchingRef.current) {
      return;
    }

    if (fetchTimeoutRef.current) {
      clearTimeout(fetchTimeoutRef.current);
    }
    fetchTimeoutRef.current = setTimeout(() => {
      fetchBookings();
      fetchTimeoutRef.current = null;
    }, 1000); // 1 second debounce
  }, [fetchBookings]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (fetchTimeoutRef.current) {
        clearTimeout(fetchTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/admin');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchBookings();
    }
  }, [isAuthenticated]); // Only depend on isAuthenticated

  // Store debouncedFetchBookings in a ref so SSE callbacks always have latest version
  const debouncedFetchRef = useRef(debouncedFetchBookings);
  useEffect(() => {
    debouncedFetchRef.current = debouncedFetchBookings;
  }, [debouncedFetchBookings]);

  // Memoize SSE event handlers to prevent re-subscription
  const sseEvents = useMemo(() => ({
    'booking.created': () => {
      debouncedFetchRef.current();
    },
    'booking.updated': () => {
      debouncedFetchRef.current();
    },
    'booking.deleted': () => {
      debouncedFetchRef.current();
    },
  }), []);

  // Listen for real-time booking events via SSE
  useSSEMultiple(sseEvents, []);

  const handleLogoutClick = () => {
    setIsLogoutModalOpen(true);
  };

  const handleLogoutConfirm = async () => {
    try {
      await axios.post(
        `${API_URL}/admin/logout`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      logout();
      router.push('/admin?loggedOut=true');
    } catch (error) {
      logout();
      router.push('/admin?loggedOut=true');
    }
  };

  const handleCreate = () => {
    setIsEditMode(false);
    setSelectedBooking(null);
    const now = new Date();
    now.setHours(now.getHours() + 1, 0, 0, 0);
    const defaultDate = format(now, 'yyyy-MM-dd');
    const defaultStartTime = format(now, 'HH:mm');
    const endTime = new Date(now.getTime() + 30 * 60000);
    const defaultEndTime = format(endTime, 'HH:mm');
    setFormData({
      date: defaultDate,
      start_time: defaultStartTime,
      end_time: defaultEndTime,
      user_name: ''
    });
    setIsModalOpen(true);
  };

  const handleEdit = (booking: Booking) => {
    setIsEditMode(true);
    setSelectedBooking(booking);
    const startDate = parseISO(booking.start_time);
    const bookingDate = format(startDate, 'yyyy-MM-dd');
    const bookingStartTime = format(startDate, 'HH:mm');
    let bookingEndTime = '';
    if (booking.end_time) {
      bookingEndTime = format(parseISO(booking.end_time), 'HH:mm');
    } else {
      const endDate = new Date(startDate.getTime() + (booking.duration || 30) * 60000);
      bookingEndTime = format(endDate, 'HH:mm');
    }
    setFormData({
      date: bookingDate,
      start_time: bookingStartTime,
      end_time: bookingEndTime,
      user_name: booking.user_name,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Сигурни ли сте, че искате да изтриете тази резервация?')) return;

    try {
      await axios.delete(`${API_URL}/admin/bookings/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Резервацията е изтрита успешно');
      setSelectedIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
      fetchBookings();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Грешка при изтриване');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredBookings.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredBookings.map(b => b.id)));
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;

    const count = selectedIds.size;
    if (!confirm(`Сигурни ли сте, че искате да изтриете ${count} резервации?`)) return;

    try {
      const deletePromises = Array.from(selectedIds).map(id =>
        axios.delete(`${API_URL}/admin/bookings/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
      );

      await Promise.all(deletePromises);
      toast.success(`${count} резервации бяха изтрити успешно`);
      setSelectedIds(new Set());
      fetchBookings();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Грешка при изтриване');
      fetchBookings();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const submitData = {
      user_name: formData.user_name,
      start_time: `${formData.date} ${formData.start_time}:00`,
      end_time: `${formData.date} ${formData.end_time}:00`,
    };

    try {
      if (isEditMode && selectedBooking) {
        const response = await axios.put(
          `${API_URL}/admin/bookings/${selectedBooking.id}`,
          submitData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        console.log('Update response:', response.data);
        toast.success('Резервацията е обновена успешно');
      } else {
        const response = await axios.post(`${API_URL}/bookings`, submitData);
        console.log('Create response:', response.data);
        toast.success('Резервацията е създадена успешно');
      }
      setIsModalOpen(false);
      fetchBookings();
    } catch (error: any) {
      console.error('Submit error:', error);
      console.error('Error response:', error.response?.data);
      const errorMessage = error.response?.data?.message
        || error.response?.data?.error
        || error.message
        || 'Грешка при запазване';
      toast.error(errorMessage);
    }
  };

  // Filter and sort bookings
  const filteredBookings = useMemo(() => {
    let filtered = [...bookings];

    // Filter for today only by default, show all when toggled
    // Bypass this rule if date filters are applied
    const hasDateFilter = dateFilter.startDate || dateFilter.endDate;
    if (!showAllBookings && !hasDateFilter) {
      filtered = filtered.filter((booking) => isToday(parseISO(booking.start_time)));
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (booking) =>
          booking.user_name.toLowerCase().includes(query) ||
          booking.id.toString().includes(query)
      );
    }

    if (dateFilter.startDate) {
      const start = startOfDay(parseISO(dateFilter.startDate));
      filtered = filtered.filter((booking) => {
        const bookingDate = parseISO(booking.start_time);
        return isAfter(bookingDate, start) || bookingDate.getTime() === start.getTime();
      });
    }

    if (dateFilter.endDate) {
      const end = endOfDay(parseISO(dateFilter.endDate));
      filtered = filtered.filter((booking) => {
        const bookingDate = parseISO(booking.start_time);
        return isBefore(bookingDate, end) || bookingDate.getTime() === end.getTime();
      });
    }

    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'date_asc':
          return parseISO(a.start_time).getTime() - parseISO(b.start_time).getTime();
        case 'date_desc':
          return parseISO(b.start_time).getTime() - parseISO(a.start_time).getTime();
        case 'name_asc':
          return a.user_name.localeCompare(b.user_name, 'bg');
        case 'name_desc':
          return b.user_name.localeCompare(a.user_name, 'bg');
        default:
          return 0;
      }
    });

    return filtered;
  }, [bookings, searchQuery, dateFilter, sortBy, showAllBookings]);

  const todayCount = useMemo(() => {
    return bookings.filter(b => isToday(parseISO(b.start_time))).length;
  }, [bookings]);

  const formatDateTime = (dateTimeString: string) => {
    try {
      return format(parseISO(dateTimeString), 'dd MMM yyyy', { locale: bg });
    } catch {
      return dateTimeString;
    }
  };

  const formatDateTimeWithTime = (dateTimeString: string) => {
    try {
      return format(parseISO(dateTimeString), 'dd MMM yyyy, HH:mm', { locale: bg });
    } catch {
      return dateTimeString;
    }
  };

  const formatTime = (dateTimeString: string) => {
    try {
      return format(parseISO(dateTimeString), 'HH:mm');
    } catch {
      return '';
    }
  };

  const formatTimeRange = (booking: Booking) => {
    const start = formatTime(booking.start_time);
    if (booking.end_time) {
      return `${start} - ${formatTime(booking.end_time)}`;
    }
    const startDate = parseISO(booking.start_time);
    const endDate = new Date(startDate.getTime() + (booking.duration || 30) * 60000);
    return `${start} - ${format(endDate, 'HH:mm')}`;
  };

  const clearFilters = () => {
    setSearchQuery('');
    setDateFilter({ startDate: '', endDate: '' });
    setSortBy('date_desc');
  };

  if (!isAuthenticated) {
    return null;
  }

  if (isLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: 'linear-gradient(to bottom right, #C5DFF8, #D6E9F5, #E8F3F8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        }}
      >
        <div style={{ position: 'relative' }}>
          <div
            style={{
              width: '4rem',
              height: '4rem',
              border: '4px solid transparent',
              borderBottomColor: '#5B9FED',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
            }}
          />
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}>
            <Calendar style={{ width: '2rem', height: '2rem', color: '#5B9FED' }} />
          </div>
        </div>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div
      style={{
        height: '100vh',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        background: 'linear-gradient(to bottom right, #C5DFF8, #D6E9F5, #E8F3F8)',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      }}
    >
      <style>{`
        @keyframes scaleIn {
          from { transform: scale(0.95); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        .animate-scale-in {
          animation: scaleIn 200ms ease-out;
        }
        input:focus, select:focus, button:focus {
          outline: none;
        }
        input::placeholder {
          color: #94a3b8;
        }
        select {
          background-image: none;
        }
        @media (max-width: 640px) {
          .hide-mobile { display: none !important; }
        }
        @media (max-width: 768px) {
          .hide-tablet { display: none !important; }
        }
        @media (min-width: 641px) {
          .show-mobile-only { display: none !important; }
        }

        /* Custom Checkbox Styling */
        .custom-checkbox {
          appearance: none;
          -webkit-appearance: none;
          width: 1.125rem;
          height: 1.125rem;
          border: 2px solid rgba(148, 163, 184, 0.6);
          border-radius: 0.375rem;
          background-color: rgba(255, 255, 255, 0.6);
          cursor: pointer;
          position: relative;
          transition: all 200ms ease;
        }
        .custom-checkbox:hover {
          border-color: #5B9FED;
          background-color: rgba(91, 159, 237, 0.1);
        }
        .custom-checkbox:checked {
          background-color: #5B9FED;
          border-color: #5B9FED;
        }
        .custom-checkbox:checked::after {
          content: '';
          position: absolute;
          left: 4px;
          top: 1px;
          width: 5px;
          height: 9px;
          border: solid white;
          border-width: 0 2px 2px 0;
          transform: rotate(45deg);
        }
        .custom-checkbox:focus {
          box-shadow: 0 0 0 3px rgba(91, 159, 237, 0.3);
        }

        /* Custom Select/Dropdown Styling */
        .custom-select {
          appearance: none;
          -webkit-appearance: none;
          -moz-appearance: none;
          width: 100%;
          padding: 0.625rem 2.5rem 0.625rem 0.75rem;
          background-color: rgba(255, 255, 255, 0.6);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.6);
          border-radius: 0.75rem;
          font-size: 0.75rem;
          color: #0f172a;
          cursor: pointer;
          transition: all 200ms ease;
          background-image: none;
        }
        .custom-select:hover {
          border-color: rgba(91, 159, 237, 0.5);
          background-color: rgba(255, 255, 255, 0.8);
        }
        .custom-select:focus {
          border-color: #5B9FED;
          box-shadow: 0 0 0 3px rgba(91, 159, 237, 0.2);
          background-color: rgba(255, 255, 255, 0.9);
        }
        .custom-select option {
          background-color: white;
          color: #0f172a;
          padding: 0.5rem;
        }
        .custom-select option:hover,
        .custom-select option:focus,
        .custom-select option:checked {
          background-color: rgba(91, 159, 237, 0.1);
        }

        /* Custom Date Input Styling */
        .custom-date-input {
          appearance: none;
          -webkit-appearance: none;
          padding: 0.625rem 0.75rem;
          background-color: rgba(255, 255, 255, 0.6);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.6);
          border-radius: 0.75rem;
          font-size: 0.75rem;
          color: #0f172a;
          cursor: pointer;
          transition: all 200ms ease;
          flex: 1;
          min-width: 120px;
        }
        .custom-date-input:hover {
          border-color: rgba(91, 159, 237, 0.5);
          background-color: rgba(255, 255, 255, 0.8);
        }
        .custom-date-input:focus {
          border-color: #5B9FED;
          box-shadow: 0 0 0 3px rgba(91, 159, 237, 0.2);
          background-color: rgba(255, 255, 255, 0.9);
        }
        .custom-date-input::-webkit-calendar-picker-indicator {
          cursor: pointer;
          opacity: 0.6;
          transition: opacity 200ms ease;
        }
        .custom-date-input:hover::-webkit-calendar-picker-indicator {
          opacity: 1;
        }
      `}</style>

      {/* Header */}
      <header
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.6)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.4)',
        }}
      >
        <div
          style={{
            maxWidth: '80rem',
            margin: '0 auto',
            padding: '0 1rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              height: '4rem',
            }}
          >
            <h1 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>Админ панел</h1>

            <button
              onClick={handleLogoutClick}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.5rem 1rem',
                borderRadius: '0.75rem',
                color: '#475569',
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
                transition: 'background-color 200ms',
                fontSize: '0.875rem',
                fontWeight: 500,
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.5)'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <LogOut style={{ width: '1rem', height: '1rem' }} />
              <span className="hide-mobile">Изход</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        style={{
          flex: 1,
          maxWidth: '80rem',
          width: '100%',
          margin: '0 auto',
          padding: '1.5rem 1rem',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        {/* Stats Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '1rem',
            marginBottom: '1rem',
            flexShrink: 0,
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.6)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              borderRadius: '1rem',
              border: '1px solid rgba(255, 255, 255, 0.4)',
              padding: '1rem',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <p style={{ fontSize: '1rem', color: '#64748b', margin: 0, fontWeight: 500 }}>Общо резервации</p>
            <p style={{ fontSize: '1.75rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>{bookings.length}</p>
          </div>
          <div
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.6)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              borderRadius: '1rem',
              border: '1px solid rgba(255, 255, 255, 0.4)',
              padding: '1rem',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <p style={{ fontSize: '1rem', color: '#64748b', margin: 0, fontWeight: 500 }}>Днес</p>
            <p style={{ fontSize: '1.75rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>{todayCount}</p>
          </div>
        </div>

        {/* Filter Bar */}
        <div
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.6)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderRadius: '1rem',
            border: '1px solid rgba(255, 255, 255, 0.4)',
            padding: '1rem',
            marginBottom: '1rem',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
            flexShrink: 0,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            {/* Search Row */}
            <div style={{ position: 'relative', width: '100%' }}>
              <Search
                style={{
                  position: 'absolute',
                  left: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '1rem',
                  height: '1rem',
                  color: '#94a3b8',
                }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Търсене по име или ID..."
                style={{
                  width: '100%',
                  paddingLeft: '2.5rem',
                  paddingRight: '1rem',
                  paddingTop: '0.625rem',
                  paddingBottom: '0.625rem',
                  backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  border: '1px solid rgba(255, 255, 255, 0.8)',
                  borderRadius: '0.75rem',
                  fontSize: '0.875rem',
                  color: '#0f172a',
                  boxSizing: 'border-box',
                  transition: 'all 200ms ease',
                }}
              />
            </div>

            {/* Filters Row */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.5rem',
                alignItems: 'center',
              }}
            >
              {/* Date Filters */}
              <input
                type="date"
                className="custom-date-input"
                value={dateFilter.startDate}
                onChange={(e) => {
                  setDateFilter({ ...dateFilter, startDate: e.target.value });
                  if (e.target.value) setShowAllBookings(false);
                }}
              />
              <input
                type="date"
                className="custom-date-input"
                value={dateFilter.endDate}
                onChange={(e) => {
                  setDateFilter({ ...dateFilter, endDate: e.target.value });
                  if (e.target.value) setShowAllBookings(false);
                }}
              />

              {/* Sort */}
              <div style={{ position: 'relative', flex: '1', minWidth: '140px' }}>
                <select
                  className="custom-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                >
                  <option value="date_desc">Нови първо</option>
                  <option value="date_asc">Стари първо</option>
                  <option value="name_asc">Име А-Я</option>
                  <option value="name_desc">Име Я-А</option>
                </select>
                <ChevronDown
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '1rem',
                    height: '1rem',
                    color: '#64748b',
                    pointerEvents: 'none',
                    transition: 'color 200ms ease',
                  }}
                />
              </div>

              {/* Clear Filters */}
              {(searchQuery || dateFilter.startDate || dateFilter.endDate) && (
                <button
                  onClick={clearFilters}
                  style={{
                    padding: '0.625rem 0.75rem',
                    fontSize: '0.75rem',
                    color: '#475569',
                    fontWeight: 500,
                    backgroundColor: 'transparent',
                    border: 'none',
                    borderRadius: '0.75rem',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Изчисти
                </button>
              )}

              {/* Bulk Delete Button */}
              {selectedIds.size > 0 && (
                <button
                  onClick={handleBulkDelete}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    padding: '0.625rem 1rem',
                    backgroundColor: 'rgba(254, 202, 202, 0.8)',
                    color: '#991b1b',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    borderRadius: '0.75rem',
                    border: '1px solid rgba(252, 165, 165, 0.6)',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(239, 68, 68, 0.15)',
                    whiteSpace: 'nowrap',
                    transition: 'all 200ms ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(254, 202, 202, 1)';
                    e.currentTarget.style.borderColor = 'rgba(252, 165, 165, 0.8)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(254, 202, 202, 0.8)';
                    e.currentTarget.style.borderColor = 'rgba(252, 165, 165, 0.6)';
                  }}
                >
                  <Trash2 style={{ width: '1rem', height: '1rem', color: '#f87171' }} />
                  <span>Изтрий ({selectedIds.size})</span>
                </button>
              )}

              {/* Show All Bookings Toggle */}
              <button
                onClick={() => {
                  setShowAllBookings(!showAllBookings);
                  // Clear date filters when toggling
                  if (!showAllBookings) {
                    setDateFilter({ startDate: '', endDate: '' });
                  }
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  padding: '0.625rem 1rem',
                  backgroundColor: showAllBookings ? 'rgba(91, 159, 237, 0.2)' : 'rgba(255, 255, 255, 0.6)',
                  color: showAllBookings ? '#3b82f6' : '#64748b',
                  fontSize: '0.75rem',
                  fontWeight: 500,
                  borderRadius: '0.75rem',
                  border: showAllBookings ? '1px solid rgba(91, 159, 237, 0.4)' : '1px solid rgba(255, 255, 255, 0.6)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 200ms',
                }}
              >
                Всички
              </button>

              {/* New Booking Button (icon only) */}
              <button
                onClick={handleCreate}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0.625rem',
                  backgroundColor: '#5B9FED',
                  color: 'white',
                  borderRadius: '0.75rem',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(91, 159, 237, 0.25)',
                  transition: 'background-color 200ms',
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#4A8FDC'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#5B9FED'}
                title="Нова резервация"
              >
                <Plus style={{ width: '1rem', height: '1rem' }} />
              </button>
            </div>
          </div>
        </div>

        {/* Bookings Table */}
        <div
          style={{
            flex: 1,
            backgroundColor: 'rgba(255, 255, 255, 0.6)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderRadius: '1rem',
            border: '1px solid rgba(255, 255, 255, 0.4)',
            overflow: 'hidden',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}
        >
          {filteredBookings.length === 0 ? (
            <div style={{ padding: '3rem 1rem', textAlign: 'center' }}>
              <Calendar style={{ width: '3rem', height: '3rem', color: '#cbd5e1', margin: '0 auto 0.75rem' }} />
              <p style={{ color: '#64748b', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Няма намерени резервации</p>
              {bookings.length === 0 ? (
                <button
                  onClick={handleCreate}
                  style={{
                    fontSize: '0.875rem',
                    color: '#5B9FED',
                    fontWeight: 500,
                    backgroundColor: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  Създайте първата резервация
                </button>
              ) : (
                <button
                  onClick={clearFilters}
                  style={{
                    fontSize: '0.875rem',
                    color: '#5B9FED',
                    fontWeight: 500,
                    backgroundColor: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  Изчистете филтрите
                </button>
              )}
            </div>
          ) : (
            <div style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.6)' }}>
                    <th style={{ textAlign: 'center', padding: '1rem 0.75rem', width: '50px' }}>
                      <input
                        type="checkbox"
                        className="custom-checkbox"
                        checked={filteredBookings.length > 0 && selectedIds.size === filteredBookings.length}
                        onChange={toggleSelectAll}
                      />
                    </th>
                    <th style={{ textAlign: 'left', padding: '1rem 1.25rem', fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Клиент</th>
                    <th className="hide-mobile" style={{ textAlign: 'left', padding: '1rem 1.25rem', fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Дата</th>
                    <th style={{ textAlign: 'left', padding: '1rem 1.25rem', fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Час</th>
                    <th className="hide-tablet" style={{ textAlign: 'left', padding: '1rem 1.25rem', fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Създадена</th>
                    <th style={{ textAlign: 'right', padding: '1rem 1.25rem', fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.map((booking) => (
                    <tr
                      key={booking.id}
                      style={{
                        borderBottom: '1px solid rgba(255, 255, 255, 0.4)',
                        backgroundColor: selectedIds.has(booking.id) ? 'rgba(91, 159, 237, 0.1)' : 'transparent',
                      }}
                      onMouseEnter={(e) => {
                        if (!selectedIds.has(booking.id)) {
                          e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.3)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = selectedIds.has(booking.id) ? 'rgba(91, 159, 237, 0.1)' : 'transparent';
                      }}
                    >
                      <td style={{ textAlign: 'center', padding: '1rem 0.75rem' }}>
                        <input
                          type="checkbox"
                          className="custom-checkbox"
                          checked={selectedIds.has(booking.id)}
                          onChange={() => toggleSelect(booking.id)}
                        />
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <span style={{ fontSize: '0.9rem', fontWeight: 500, color: '#0f172a' }}>{booking.user_name}</span>
                      </td>
                      <td className="hide-mobile" style={{ padding: '1rem 1.25rem', fontSize: '0.9rem', color: '#475569' }}>
                        {formatDateTime(booking.start_time)}
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', color: '#475569' }}>
                          <Clock style={{ width: '1rem', height: '1rem' }} />
                          {formatTimeRange(booking)}
                        </div>
                      </td>
                      <td className="hide-tablet" style={{ padding: '1rem 1.25rem', fontSize: '0.85rem', color: '#64748b' }}>
                        {formatDateTimeWithTime(booking.created_at)}
                      </td>
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.5rem' }}>
                          <button
                            onClick={() => handleEdit(booking)}
                            style={{
                              padding: '0.625rem',
                              color: '#94a3b8',
                              backgroundColor: 'transparent',
                              border: 'none',
                              borderRadius: '0.5rem',
                              cursor: 'pointer',
                              transition: 'all 200ms',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.color = '#5B9FED';
                              e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.5)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.color = '#94a3b8';
                              e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                            title="Редактирай"
                          >
                            <Edit2 style={{ width: '1.25rem', height: '1.25rem' }} />
                          </button>
                          <button
                            onClick={() => handleDelete(booking.id)}
                            style={{
                              padding: '0.625rem',
                              color: '#f87171',
                              backgroundColor: 'transparent',
                              border: 'none',
                              borderRadius: '0.5rem',
                              cursor: 'pointer',
                              transition: 'all 200ms',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.color = '#ef4444';
                              e.currentTarget.style.backgroundColor = 'rgba(254,226,226,0.5)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.color = '#f87171';
                              e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                            title="Изтрий"
                          >
                            <Trash2 style={{ width: '1.25rem', height: '1.25rem' }} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </main>

      {/* Modal */}
      {isModalOpen && (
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
            padding: '1rem',
            zIndex: 50,
          }}
        >
          <div
            className="animate-scale-in"
            style={{
              backgroundColor: 'white',
              borderRadius: '1.5rem',
              maxWidth: '28rem',
              width: '100%',
              boxShadow: '0 25px 80px rgba(0, 0, 0, 0.25)',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid #f1f5f9',
              }}
            >
              <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#0f172a', margin: 0 }}>
                {isEditMode ? 'Редактиране на резервация' : 'Нова резервация'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{
                  padding: '0.5rem',
                  color: '#94a3b8',
                  backgroundColor: 'transparent',
                  border: 'none',
                  borderRadius: '0.5rem',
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
                <X style={{ width: '1.25rem', height: '1.25rem' }} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} style={{ padding: '1.5rem' }}>
              <div style={{ marginBottom: '1rem' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    color: '#374151',
                    marginBottom: '0.5rem',
                  }}
                >
                  Име на клиент
                </label>
                <input
                  type="text"
                  required
                  value={formData.user_name}
                  onChange={(e) => setFormData({ ...formData, user_name: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.625rem 1rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '0.75rem',
                    fontSize: '0.875rem',
                    color: '#0f172a',
                    boxSizing: 'border-box',
                  }}
                  placeholder="Въведете име"
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    color: '#374151',
                    marginBottom: '0.5rem',
                  }}
                >
                  Дата
                </label>
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.625rem 1rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '0.75rem',
                    fontSize: '0.875rem',
                    color: '#0f172a',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem' }}>
                <div style={{ flex: 1 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: 500,
                      color: '#374151',
                      marginBottom: '0.5rem',
                    }}
                  >
                    Старт
                  </label>
                  <input
                    type="time"
                    required
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.625rem 1rem',
                      border: '1px solid #e2e8f0',
                      borderRadius: '0.75rem',
                      fontSize: '0.875rem',
                      color: '#0f172a',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.875rem',
                      fontWeight: 500,
                      color: '#374151',
                      marginBottom: '0.5rem',
                    }}
                  >
                    Край
                  </label>
                  <input
                    type="time"
                    required
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.625rem 1rem',
                      border: '1px solid #e2e8f0',
                      borderRadius: '0.75rem',
                      fontSize: '0.875rem',
                      color: '#0f172a',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    flex: 1,
                    padding: '0.625rem 1rem',
                    border: '1px solid #e2e8f0',
                    color: '#475569',
                    fontWeight: 500,
                    borderRadius: '0.75rem',
                    backgroundColor: 'white',
                    cursor: 'pointer',
                    transition: 'background-color 200ms',
                    fontSize: '0.875rem',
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
                    padding: '0.625rem 1rem',
                    backgroundColor: '#5B9FED',
                    color: 'white',
                    fontWeight: 500,
                    borderRadius: '0.75rem',
                    border: 'none',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(91, 159, 237, 0.25)',
                    transition: 'background-color 200ms',
                    fontSize: '0.875rem',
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
      )}

      {/* Logout Confirmation Modal */}
      {isLogoutModalOpen && (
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
            padding: '1rem',
            zIndex: 50,
          }}
        >
          <div
            className="animate-scale-in"
            style={{
              backgroundColor: 'white',
              borderRadius: '1.5rem',
              maxWidth: '24rem',
              width: '100%',
              boxShadow: '0 25px 80px rgba(0, 0, 0, 0.25)',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid #f1f5f9',
              }}
            >
              <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#0f172a', margin: 0 }}>
                Изход
              </h3>
              <button
                onClick={() => setIsLogoutModalOpen(false)}
                style={{
                  padding: '0.5rem',
                  color: '#94a3b8',
                  backgroundColor: 'transparent',
                  border: 'none',
                  borderRadius: '0.5rem',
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
                <X style={{ width: '1.25rem', height: '1.25rem' }} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.5rem' }}>
              <p style={{ fontSize: '0.875rem', color: '#475569', margin: '0 0 1.5rem 0', textAlign: 'center' }}>
                Сигурни ли сте, че искате да излезете?
              </p>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setIsLogoutModalOpen(false)}
                  style={{
                    flex: 1,
                    padding: '0.625rem 1rem',
                    border: '1px solid #e2e8f0',
                    color: '#475569',
                    fontWeight: 500,
                    borderRadius: '0.75rem',
                    backgroundColor: 'white',
                    cursor: 'pointer',
                    transition: 'background-color 200ms',
                    fontSize: '0.875rem',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
                >
                  Отказ
                </button>
                <button
                  type="button"
                  onClick={handleLogoutConfirm}
                  style={{
                    flex: 1,
                    padding: '0.625rem 1rem',
                    backgroundColor: '#f87171',
                    color: 'white',
                    fontWeight: 500,
                    borderRadius: '0.75rem',
                    border: 'none',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(248, 113, 113, 0.25)',
                    transition: 'background-color 200ms',
                    fontSize: '0.875rem',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#ef4444'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#f87171'}
                >
                  Изход
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
