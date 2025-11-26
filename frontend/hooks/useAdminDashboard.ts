import { useState, useEffect, useMemo, useCallback, useRef, useLayoutEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAdminStore } from '@/store/adminStore';
import { toast } from 'react-hot-toast';
import axios from 'axios';
import { format, parseISO, isToday, isAfter, isBefore, startOfDay, endOfDay } from 'date-fns';
import { useSSEMultiple } from '@/hooks/useSSE';
import { Booking, BookingFormData, SortOption, ScreenSize, DateFilter } from '@/types/admin';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
const SESSION_TIMEOUT = 15 * 60 * 1000;

export function useAdminDashboard() {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, hasHydrated, token, logout, user } = useAdminStore();

  // Core state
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
  const [dateFilter, setDateFilter] = useState<DateFilter>({ startDate: '', endDate: '' });
  const [sortBy, setSortBy] = useState<SortOption>('date_desc');
  const [showAllBookings, setShowAllBookings] = useState(false);

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Highlight state for SSE updates
  const [highlightedIds, setHighlightedIds] = useState<Set<number>>(new Set());

  // Modals
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'single' | 'bulk'; id?: number }>({ type: 'single' });

  // Screen size
  const [screenSize, setScreenSize] = useState<ScreenSize>('md');
  const [isMounted, setIsMounted] = useState(false);

  // Refs
  const fetchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isFetchingRef = useRef<boolean>(false);
  const sessionTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const debouncedFetchRef = useRef<() => void>(() => {});

  // Screen size detection
  useLayoutEffect(() => {
    setIsMounted(true);
    const getScreenSize = (): ScreenSize => {
      const width = window.innerWidth;
      if (width >= 1280) return 'xl';
      if (width >= 1024) return 'lg';
      if (width >= 768) return 'md';
      return 'sm';
    };

    const updateScreenSize = () => setScreenSize(getScreenSize());
    updateScreenSize();
    window.addEventListener('resize', updateScreenSize);
    return () => window.removeEventListener('resize', updateScreenSize);
  }, []);

  // Session timeout
  const resetSessionTimeout = useCallback(() => {
    if (sessionTimeoutRef.current) clearTimeout(sessionTimeoutRef.current);
    sessionTimeoutRef.current = setTimeout(() => {
      logout();
      toast.error('Сесията изтече поради неактивност');
      router.push('/admin');
    }, SESSION_TIMEOUT);
  }, [logout, router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const activityEvents = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    const handleActivity = () => resetSessionTimeout();
    activityEvents.forEach(event => document.addEventListener(event, handleActivity, { passive: true }));
    resetSessionTimeout();
    return () => {
      activityEvents.forEach(event => document.removeEventListener(event, handleActivity));
      if (sessionTimeoutRef.current) clearTimeout(sessionTimeoutRef.current);
    };
  }, [isAuthenticated, resetSessionTimeout]);

  // Fetch bookings
  const fetchBookings = useCallback(async () => {
    const currentToken = useAdminStore.getState().token;
    const currentIsAuthenticated = useAdminStore.getState().isAuthenticated;
    if (!currentIsAuthenticated || !currentToken || isFetchingRef.current) return;

    isFetchingRef.current = true;
    setIsLoading(true);
    try {
      const response = await axios.get(`${API_URL}/admin/bookings`, {
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      setBookings(response.data.data || []);
    } catch {
      toast.error('Грешка при зареждане на резервациите');
    } finally {
      setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, []);

  const debouncedFetchBookings = useCallback(() => {
    if (isFetchingRef.current) return;
    if (fetchTimeoutRef.current) clearTimeout(fetchTimeoutRef.current);
    fetchTimeoutRef.current = setTimeout(() => {
      fetchBookings();
      fetchTimeoutRef.current = null;
    }, 1000);
  }, [fetchBookings]);

  useEffect(() => {
    debouncedFetchRef.current = debouncedFetchBookings;
  }, [debouncedFetchBookings]);

  useEffect(() => {
    return () => {
      if (fetchTimeoutRef.current) clearTimeout(fetchTimeoutRef.current);
    };
  }, []);

  // Wait for hydration before redirecting
  useEffect(() => {
    if (hasHydrated && !isAuthenticated) {
      router.push(`/admin?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [hasHydrated, isAuthenticated, router, pathname]);

  useEffect(() => {
    if (isAuthenticated) fetchBookings();
  }, [isAuthenticated]);

  // SSE events
  const sseEvents = useMemo(() => ({
    'booking.created': (data: { id: number; user_name: string; start_time: string; end_time: string | null }) => {
      if (data?.id) {
        // Add new booking to the list (only if it doesn't already exist)
        const newBooking: Booking = {
          id: data.id,
          user_name: data.user_name,
          start_time: data.start_time,
          end_time: data.end_time || undefined,
          created_at: new Date().toISOString(),
        };
        setBookings(prev => {
          // Check if booking already exists to prevent duplicates
          if (prev.some(b => b.id === data.id)) {
            return prev;
          }
          return [newBooking, ...prev];
        });

        // Highlight the new booking
        setHighlightedIds(prev => new Set(prev).add(data.id));
        setTimeout(() => {
          setHighlightedIds(prev => {
            const newSet = new Set(prev);
            newSet.delete(data.id);
            return newSet;
          });
        }, 3000);
      }
    },
    'booking.updated': (data: { id: number; user_name: string; start_time: string; end_time: string | null }) => {
      if (data?.id) {
        // Update the booking in place
        setBookings(prev => prev.map(booking =>
          booking.id === data.id
            ? { ...booking, user_name: data.user_name, start_time: data.start_time, end_time: data.end_time || undefined }
            : booking
        ));

        // Highlight the updated booking
        setHighlightedIds(prev => new Set(prev).add(data.id));
        setTimeout(() => {
          setHighlightedIds(prev => {
            const newSet = new Set(prev);
            newSet.delete(data.id);
            return newSet;
          });
        }, 3000);
      }
    },
    'booking.deleted': (data: { id: number }) => {
      if (data?.id) {
        // Remove the booking from the list
        setBookings(prev => prev.filter(booking => booking.id !== data.id));
        // Also remove from selection if selected
        setSelectedIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(data.id);
          return newSet;
        });
      }
    },
  }), []);

  useSSEMultiple(sseEvents, []);

  // Handlers
  const handleLogoutClick = () => setIsLogoutModalOpen(true);

  const handleLogoutConfirm = async () => {
    try {
      await axios.post(`${API_URL}/admin/logout`, {}, { headers: { Authorization: `Bearer ${token}` } });
    } catch {}
    logout();
    router.push('/admin?loggedOut=true');
  };

  const handleCreate = () => {
    setIsEditMode(false);
    setSelectedBooking(null);
    const now = new Date();
    now.setHours(now.getHours() + 1, 0, 0, 0);
    setFormData({
      date: format(now, 'yyyy-MM-dd'),
      start_time: format(now, 'HH:mm'),
      end_time: format(new Date(now.getTime() + 30 * 60000), 'HH:mm'),
      user_name: user?.name || ''
    });
    setIsModalOpen(true);
  };

  const handleEdit = (booking: Booking) => {
    setIsEditMode(true);
    setSelectedBooking(booking);
    const startDate = parseISO(booking.start_time);
    let endTime = '';
    if (booking.end_time) {
      endTime = format(parseISO(booking.end_time), 'HH:mm');
    } else {
      endTime = format(new Date(startDate.getTime() + (booking.duration || 30) * 60000), 'HH:mm');
    }
    setFormData({
      date: format(startDate, 'yyyy-MM-dd'),
      start_time: format(startDate, 'HH:mm'),
      end_time: endTime,
      user_name: booking.user_name,
    });
    setIsModalOpen(true);
  };

  const handleDelete = (id: number) => {
    setDeleteTarget({ type: 'single', id });
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (deleteTarget.type === 'single' && deleteTarget.id) {
      try {
        await axios.delete(`${API_URL}/admin/bookings/${deleteTarget.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Резервацията е изтрита успешно');
        setSelectedIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(deleteTarget.id!);
          return newSet;
        });
        fetchBookings();
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Грешка при изтриване');
      }
    } else if (deleteTarget.type === 'bulk') {
      try {
        await Promise.all(Array.from(selectedIds).map(id =>
          axios.delete(`${API_URL}/admin/bookings/${id}`, {
            headers: { Authorization: `Bearer ${token}` },
          })
        ));
        toast.success(`${selectedIds.size} резервации бяха изтрити успешно`);
        setSelectedIds(new Set());
        fetchBookings();
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Грешка при изтриване');
        fetchBookings();
      }
    }
    setIsDeleteModalOpen(false);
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
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      return newSet;
    });
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    setDeleteTarget({ type: 'bulk' });
    setIsDeleteModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedDate = parseISO(formData.date);
    if (isBefore(selectedDate, startOfDay(new Date()))) {
      toast.error('Не можете да създавате резервации за минали дати');
      return;
    }

    const submitData = {
      user_name: formData.user_name,
      start_time: `${formData.date} ${formData.start_time}:00`,
      end_time: `${formData.date} ${formData.end_time}:00`,
    };

    try {
      if (isEditMode && selectedBooking) {
        await axios.put(`${API_URL}/admin/bookings/${selectedBooking.id}`, submitData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Резервацията е обновена успешно');
      } else {
        await axios.post(`${API_URL}/admin/bookings`, submitData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Резервацията е създадена успешно');
      }
      setIsModalOpen(false);
      fetchBookings();
    } catch (error: any) {
      // Get the first validation error or the main message
      const errors = error.response?.data?.errors;
      let errorMessage = error.response?.data?.message || error.response?.data?.error || 'Грешка при запазване';

      if (errors) {
        // Get the first error message from validation errors
        const firstError = Object.values(errors).flat()[0] as string;
        if (firstError) {
          errorMessage = firstError;
        }
      }

      toast.error(errorMessage);
    }
  };

  // Filtered bookings
  const filteredBookings = useMemo(() => {
    let filtered = [...bookings];
    const hasDateFilter = dateFilter.startDate || dateFilter.endDate;

    if (!showAllBookings && !hasDateFilter) {
      filtered = filtered.filter(b => isToday(parseISO(b.start_time)));
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(b =>
        b.user_name.toLowerCase().includes(query) || b.id.toString().includes(query)
      );
    }

    if (dateFilter.startDate) {
      const start = startOfDay(parseISO(dateFilter.startDate));
      filtered = filtered.filter(b => {
        const d = parseISO(b.start_time);
        return isAfter(d, start) || d.getTime() === start.getTime();
      });
    }

    if (dateFilter.endDate) {
      const end = endOfDay(parseISO(dateFilter.endDate));
      filtered = filtered.filter(b => {
        const d = parseISO(b.start_time);
        return isBefore(d, end) || d.getTime() === end.getTime();
      });
    }

    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'date_asc': return parseISO(a.start_time).getTime() - parseISO(b.start_time).getTime();
        case 'date_desc': return parseISO(b.start_time).getTime() - parseISO(a.start_time).getTime();
        case 'time_asc': return format(parseISO(a.start_time), 'HH:mm').localeCompare(format(parseISO(b.start_time), 'HH:mm'));
        case 'time_desc': return format(parseISO(b.start_time), 'HH:mm').localeCompare(format(parseISO(a.start_time), 'HH:mm'));
        case 'name_asc': return a.user_name.localeCompare(b.user_name, 'bg');
        case 'name_desc': return b.user_name.localeCompare(a.user_name, 'bg');
        case 'created_desc': return parseISO(b.created_at).getTime() - parseISO(a.created_at).getTime();
        case 'created_asc': return parseISO(a.created_at).getTime() - parseISO(b.created_at).getTime();
        default: return 0;
      }
    });

    return filtered;
  }, [bookings, searchQuery, dateFilter, sortBy, showAllBookings]);

  const todayCount = useMemo(() => bookings.filter(b => isToday(parseISO(b.start_time))).length, [bookings]);

  const clearFilters = () => {
    setSearchQuery('');
    setDateFilter({ startDate: '', endDate: '' });
    setSortBy('date_desc');
  };

  return {
    // State
    bookings,
    isLoading,
    isModalOpen,
    setIsModalOpen,
    isEditMode,
    selectedBooking,
    formData,
    setFormData,
    searchQuery,
    setSearchQuery,
    dateFilter,
    setDateFilter,
    sortBy,
    setSortBy,
    showAllBookings,
    setShowAllBookings,
    selectedIds,
    highlightedIds,
    isLogoutModalOpen,
    setIsLogoutModalOpen,
    isDeleteModalOpen,
    setIsDeleteModalOpen,
    deleteTarget,
    screenSize,
    isMounted,
    isAuthenticated,
    hasHydrated,
    token,

    // Computed
    filteredBookings,
    todayCount,

    // Handlers
    handleLogoutClick,
    handleLogoutConfirm,
    handleCreate,
    handleEdit,
    handleDelete,
    handleDeleteConfirm,
    toggleSelectAll,
    toggleSelect,
    handleBulkDelete,
    handleSubmit,
    clearFilters,
    fetchBookings,
  };
}
