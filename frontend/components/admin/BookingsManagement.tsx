'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { Calendar, Search, Clock, Filter, Grid3x3, Table2, Plus, X, User, Edit2, Trash2 } from 'lucide-react';
import { format, parseISO, isAfter, isBefore, startOfDay, endOfDay } from 'date-fns';
import { bg } from 'date-fns/locale';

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
  start_time: string;
  user_name: string;
}

interface Props {
  token: string;
}

type ViewMode = 'timeline' | 'table';

export default function BookingsManagement({ token }: Props) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('timeline');
  const [dateFilter, setDateFilter] = useState({
    startDate: '',
    endDate: '',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [formData, setFormData] = useState<BookingFormData>({
    start_time: '',
    user_name: '',
  });
  const startDateRef = useRef<HTMLInputElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);

  // Working hours: 9 AM to 6 PM
  const WORK_START_HOUR = 9;
  const WORK_END_HOUR = 18;
  const TIME_SLOTS = Array.from({ length: WORK_END_HOUR - WORK_START_HOUR + 1 }, (_, i) => WORK_START_HOUR + i);

  useEffect(() => {
    fetchBookings();

    // Listen for real-time booking events
    const handleBookingCreated = (data: any) => {
      console.log('📥 Admin: Booking created event received:', data);
      fetchBookings();
      toast.success(`Нова резервация: ${data.user_name}`);
    };

    const handleBookingUpdated = (data: any) => {
      console.log('📥 Admin: Booking updated event received:', data);
      fetchBookings();
      toast.success(`Резервация #${data.id} обновена`);
    };

    const handleBookingDeleted = (data: any) => {
      console.log('📥 Admin: Booking deleted event received:', data);
      fetchBookings();
      toast.success(`Резервацията е изтрита`);
    };
  }, []);

  const fetchBookings = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get(`${API_URL}/admin/bookings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setBookings(response.data.data || []);
    } catch (error: any) {
      toast.error('Грешка при зареждане на резервациите');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreate = () => {
    setIsEditMode(false);
    setSelectedBooking(null);
    setFormData({ start_time: '', user_name: '' });
    setIsModalOpen(true);
  };

  const handleEdit = (booking: Booking) => {
    setIsEditMode(true);
    setSelectedBooking(booking);
    setFormData({
      start_time: booking.start_time,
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
      fetchBookings();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Грешка при изтриване на резервацията');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (isEditMode && selectedBooking) {
        await axios.put(
          `${API_URL}/admin/bookings/${selectedBooking.id}`,
          formData,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        toast.success('Резервацията е обновена успешно');
      } else {
        await axios.post(`${API_URL}/bookings`, formData);
        toast.success('Резервацията е създадена успешно');
      }
      setIsModalOpen(false);
      fetchBookings();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Грешка при запазване на резервацията');
    }
  };

  const filteredBookings = useMemo(() => {
    let filtered = [...bookings];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (booking) =>
          booking.user_name.toLowerCase().includes(query) ||
          booking.id.toString().includes(query)
      );
    }

    // Date range filter
    if (dateFilter.startDate) {
      const startDate = startOfDay(parseISO(dateFilter.startDate));
      filtered = filtered.filter((booking) => {
        const bookingDate = parseISO(booking.start_time);
        return isAfter(bookingDate, startDate) || bookingDate.getTime() === startDate.getTime();
      });
    }

    if (dateFilter.endDate) {
      const endDate = endOfDay(parseISO(dateFilter.endDate));
      filtered = filtered.filter((booking) => {
        const bookingDate = parseISO(booking.start_time);
        return isBefore(bookingDate, endDate) || bookingDate.getTime() === endDate.getTime();
      });
    }

    return filtered;
  }, [bookings, searchQuery, dateFilter]);

  // Group bookings by date
  const groupedBookings = useMemo(() => {
    const groups: { [key: string]: Booking[] } = {};

    filteredBookings.forEach((booking) => {
      const dateKey = format(parseISO(booking.start_time), 'yyyy-MM-dd');
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(booking);
    });

    return Object.entries(groups)
      .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
      .slice(0, 10); // Show only recent 10 days
  }, [filteredBookings]);

  const getBookingPosition = (booking: Booking) => {
    const startTime = parseISO(booking.start_time);
    const hour = startTime.getHours();
    const minute = startTime.getMinutes();

    // Calculate position based on the visual grid
    // The grid has TIME_SLOTS.length columns (10 columns: 9, 10, 11...18)
    // Each column represents 1 hour and takes up equal width
    const hoursFromStart = hour - WORK_START_HOUR;
    const fractionalHour = minute / 60;
    const totalHoursFromStart = hoursFromStart + fractionalHour;

    // Each time slot column takes up (100 / TIME_SLOTS.length)% of the width
    const percentPerHour = 100 / TIME_SLOTS.length;
    const leftPercent = totalHoursFromStart * percentPerHour;

    // Calculate duration from start_time and end_time
    let duration = 30; // default in minutes
    if (booking.end_time) {
      const endTime = parseISO(booking.end_time);
      duration = Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60));
    } else if (booking.duration) {
      duration = booking.duration;
    }

    // Convert duration to hours and calculate width
    const durationInHours = duration / 60;
    const widthPercent = durationInHours * percentPerHour;

    return {
      left: `${Math.max(0, Math.min(leftPercent, 100))}%`,
      width: `${Math.max(0, Math.min(widthPercent, 100 - leftPercent))}%`,
      minutesFromStart: hoursFromStart * 60 + minute,
      duration
    };
  };

  // Smart vertical positioning to avoid overlaps
  const getBookingVerticalPosition = (bookings: Booking[], currentIndex: number, rowHeight: number) => {
    const currentBooking = bookings[currentIndex];
    const currentPos = getBookingPosition(currentBooking);

    // Find which "lane" this booking should be in
    let lane = 0;
    const lanes: Array<{ end: number }> = [];

    for (let i = 0; i < currentIndex; i++) {
      const otherBooking = bookings[i];
      const otherPos = getBookingPosition(otherBooking);

      // Check if bookings overlap horizontally
      const currentStart = currentPos.minutesFromStart;
      const currentEnd = currentPos.minutesFromStart + currentPos.duration;
      const otherStart = otherPos.minutesFromStart;
      const otherEnd = otherPos.minutesFromStart + otherPos.duration;

      const overlaps = currentStart < otherEnd && currentEnd > otherStart;

      if (overlaps) {
        // Find a free lane
        let foundLane = false;
        for (let l = 0; l < lanes.length; l++) {
          if (lanes[l].end <= currentStart) {
            lane = l;
            lanes[l].end = currentEnd;
            foundLane = true;
            break;
          }
        }
        if (!foundLane) {
          lane = lanes.length;
          lanes.push({ end: currentEnd });
        }
      }
    }

    if (lane === 0 && lanes.length === 0) {
      lanes.push({ end: currentPos.minutesFromStart + currentPos.duration });
    }

    const totalLanes = Math.max(lanes.length, 1);
    const heightPercent = (1 / totalLanes) * 100;
    const topPercent = (lane / totalLanes) * 100;

    return {
      top: `${topPercent}%`,
      height: `${heightPercent}%`,
      lane,
      totalLanes
    };
  };

  const getBookingColor = (index: number) => {
    const colors = [
      'bg-gradient-to-br from-blue-100 to-blue-200 text-blue-900 border-blue-400 hover:from-blue-200 hover:to-blue-300',
      'bg-gradient-to-br from-purple-100 to-purple-200 text-purple-900 border-purple-400 hover:from-purple-200 hover:to-purple-300',
      'bg-gradient-to-br from-cyan-100 to-cyan-200 text-cyan-900 border-cyan-400 hover:from-cyan-200 hover:to-cyan-300',
      'bg-gradient-to-br from-indigo-100 to-indigo-200 text-indigo-900 border-indigo-400 hover:from-indigo-200 hover:to-indigo-300',
      'bg-gradient-to-br from-emerald-100 to-emerald-200 text-emerald-900 border-emerald-400 hover:from-emerald-200 hover:to-emerald-300',
      'bg-gradient-to-br from-pink-100 to-pink-200 text-pink-900 border-pink-400 hover:from-pink-200 hover:to-pink-300',
    ];
    return colors[index % colors.length];
  };

  const formatDateTime = (dateTimeString: string) => {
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

  const getUserInitials = (name: string) => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const calculateDuration = (booking: Booking): number => {
    if (booking.end_time) {
      const startTime = parseISO(booking.start_time);
      const endTime = parseISO(booking.end_time);
      return Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60));
    }
    return booking.duration || 30;
  };

  const formatDuration = (booking: Booking): string => {
    const minutes = calculateDuration(booking);
    if (minutes < 60) {
      return `${minutes} мин`;
    } else if (minutes === 60) {
      return '1 час';
    } else if (minutes % 60 === 0) {
      return `${minutes / 60} часа`;
    } else {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return `${hours}ч ${mins}м`;
    }
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex justify-center items-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <div className="relative">
          <div className="animate-spin rounded-full h-20 w-20 border-b-4 border-blue-600"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <Calendar className="h-10 w-10 text-blue-600" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8">
      {/* Spacer */}
      <div className="h-4"></div>

      {/* Controls Section - Redesigned */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 py-5 px-4 sm:py-6 sm:px-6 lg:py-7 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(auto,max-content)_1fr_minmax(auto,max-content)] items-stretch gap-3 sm:gap-4 lg:gap-5 w-full">
          {/* View Mode Buttons */}
          <div className="flex items-stretch gap-2 justify-start md:justify-start">
            <button
              onClick={() => setViewMode('timeline')}
              className="flex items-center gap-2 rounded-lg transition-all duration-300 whitespace-nowrap flex-1 sm:flex-none justify-center h-full"
              style={{
                backgroundColor: viewMode === 'timeline' ? '#0f172a' : '#f1f5f9',
                color: viewMode === 'timeline' ? 'white' : '#334155',
                padding: '10px 16px',
                boxShadow: viewMode === 'timeline'
                  ? '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)'
                  : '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
                fontWeight: 700,
                fontSize: '14px',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              <Grid3x3 style={{ width: '20px', height: '20px', flexShrink: 0 }} />
              <span className="hidden md:inline">График</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className="flex items-center gap-2 rounded-lg transition-all duration-300 whitespace-nowrap flex-1 sm:flex-none justify-center h-full"
              style={{
                backgroundColor: viewMode === 'table' ? '#0f172a' : '#f1f5f9',
                color: viewMode === 'table' ? 'white' : '#334155',
                padding: '10px 16px',
                boxShadow: viewMode === 'table'
                  ? '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)'
                  : '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
                fontWeight: 700,
                fontSize: '14px',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              <Table2 style={{ width: '20px', height: '20px', flexShrink: 0 }} />
              <span className="hidden md:inline">Таблица</span>
            </button>
          </div>

          {/* Date Filters - Takes all available space in center */}
          <div className="flex items-stretch justify-between gap-2 md:gap-3 lg:gap-5 md:px-1 lg:px-2 xl:px-8">
            <div
              className="rounded-lg cursor-pointer flex-1"
              style={{
                backgroundColor: '#f1f5f9',
                padding: '10px 8px',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
                border: '2px solid #cbd5e1',
                minWidth: '0'
              }}
              onClick={() => {
                startDateRef.current?.showPicker?.();
                startDateRef.current?.focus();
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                <span className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider leading-tight text-center">От дата</span>
                <div className="text-xs md:text-sm lg:text-base font-bold text-slate-900 whitespace-nowrap leading-tight text-center">
                  {dateFilter.startDate || 'дд.мм.гггг'}
                </div>
              </div>
              <input
                ref={startDateRef}
                type="date"
                value={dateFilter.startDate}
                onChange={(e) => setDateFilter({ ...dateFilter, startDate: e.target.value })}
                className="absolute w-px h-px opacity-0 pointer-events-none"
              />
            </div>

            <div
              className="rounded-lg cursor-pointer flex-1"
              style={{
                backgroundColor: '#f1f5f9',
                padding: '10px 8px',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
                border: '2px solid #cbd5e1',
                minWidth: '0'
              }}
              onClick={() => {
                endDateRef.current?.showPicker?.();
                endDateRef.current?.focus();
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                <span className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider leading-tight text-center">До дата</span>
                <div className="text-xs md:text-sm lg:text-base font-bold text-slate-900 whitespace-nowrap leading-tight text-center">
                  {dateFilter.endDate || 'дд.мм.гггг'}
                </div>
              </div>
              <input
                ref={endDateRef}
                type="date"
                value={dateFilter.endDate}
                onChange={(e) => setDateFilter({ ...dateFilter, endDate: e.target.value })}
                className="absolute w-px h-px opacity-0 pointer-events-none"
              />
            </div>
          </div>

          {/* Info Cards */}
          <div className="flex items-stretch justify-end gap-2 h-full">
            <div
              className="hidden lg:flex items-center gap-2 rounded-lg h-full"
              style={{
                backgroundColor: '#0f172a',
                padding: '10px 10px',
                boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
                color: 'white'
              }}
            >
              <Clock style={{ width: '20px', height: '20px', flexShrink: 0 }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', justifyContent: 'center' }}>
                <div className="text-[8px] font-semibold opacity-80 tracking-wide whitespace-nowrap leading-tight">РАБОТНО ВРЕМЕ</div>
                <div className="text-sm font-bold leading-tight whitespace-nowrap">9:00—18:00</div>
              </div>
            </div>
            <div
              className="flex items-center gap-2 rounded-lg flex-1 md:flex-none justify-center md:justify-start h-full"
              style={{
                backgroundColor: '#f1f5f9',
                padding: '10px 10px',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
                color: '#0f172a'
              }}
            >
              <Calendar style={{ width: '20px', height: '20px', flexShrink: 0, color: '#475569' }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', justifyContent: 'center' }}>
                <div className="hidden sm:block text-[8px] font-semibold text-slate-600 tracking-wide whitespace-nowrap leading-tight">РЕЗЕРВАЦИИ</div>
                <div className="text-xl sm:text-2xl font-bold leading-none text-slate-900">{filteredBookings.length}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Clear Filters */}
        {(dateFilter.startDate || dateFilter.endDate) && (
          <div className="mt-5 pt-5 border-t border-slate-200">
            <button
              onClick={() => {
                setSearchQuery('');
                setDateFilter({ startDate: '', endDate: '' });
              }}
              className="flex items-center gap-2 px-4 py-2 text-sm text-slate-600 hover:text-slate-900 font-medium hover:bg-slate-100 rounded-lg transition-all"
            >
              <X className="h-4 w-4" />
              Изчисти филтрите
            </button>
          </div>
        )}
      </div>

      {/* Bottom Spacer */}
      <div className="h-2"></div>

      {/* Main Content */}
      {viewMode === 'timeline' ? (
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-200 flex-1 flex flex-col overflow-hidden">
          {groupedBookings.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center py-16 px-4">
                <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gray-100 mb-4">
                  <Calendar className="h-8 w-8 sm:h-10 sm:w-10 text-gray-400" />
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">Няма намерени резервации</h3>
                <p className="text-xs sm:text-sm text-gray-500">
                  {bookings.length === 0
                    ? 'Създайте нова резервация, за да започнете.'
                    : 'Опитайте да промените филтрите.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Timeline Header */}
              <div className="flex border-b-2 border-gray-200 bg-gradient-to-b from-gray-50 to-gray-100 sticky top-0 z-20">
                <div className="w-20 sm:w-24 lg:w-32 xl:w-40 flex-shrink-0 px-2 sm:px-3 lg:px-4 py-3 sm:py-3.5 border-r-2 border-gray-200 bg-gray-50">
                  <span className="text-[10px] sm:text-xs font-bold text-gray-600 uppercase tracking-wider">Дата</span>
                </div>
                <div className="flex-1 flex">
                  {TIME_SLOTS.map((hour, idx) => (
                    <div key={hour} className={`flex-1 px-1 sm:px-2 py-3 sm:py-3.5 text-center border-r ${idx === TIME_SLOTS.length - 1 ? 'border-r-0' : 'border-gray-200'} relative`}>
                      <span className="text-[9px] sm:text-[10px] lg:text-xs font-semibold text-gray-600 whitespace-nowrap">
                        {hour}:00
                      </span>
                      {/* Half-hour indicator */}
                      <div className="absolute left-1/2 top-0 -translate-x-px w-px h-1 bg-gray-300"></div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Timeline Body */}
              <div className="flex-1 overflow-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                {groupedBookings.map(([date, dayBookings]) => {
                  // Calculate max lanes needed for this day
                  let maxLanes = 1;
                  dayBookings.forEach((_, index) => {
                    const verticalPos = getBookingVerticalPosition(dayBookings, index, 100);
                    maxLanes = Math.max(maxLanes, verticalPos.totalLanes);
                  });

                  // Calculate dynamic row height based on number of lanes (responsive)
                  const baseHeight = 80; // Base height per lane - increased for perfect visibility
                  const minHeight = Math.max(120, baseHeight * maxLanes);

                  return (
                    <div key={date} className="flex border-b-2 border-gray-100 hover:bg-gradient-to-r hover:from-gray-50/30 hover:to-transparent transition-all duration-200">
                      {/* Date Label */}
                      <div className="w-20 sm:w-24 lg:w-32 xl:w-40 flex-shrink-0 px-2 sm:px-3 lg:px-4 py-3 sm:py-4 lg:py-5 border-r-2 border-gray-200 flex flex-col justify-center bg-gradient-to-r from-gray-50/50 to-transparent">
                        <div className="text-[11px] sm:text-xs lg:text-sm font-bold text-gray-900 leading-tight">
                          {format(parseISO(date), 'dd MMM', { locale: bg })}
                        </div>
                        <div className="text-[9px] sm:text-[10px] lg:text-xs text-gray-600 mt-0.5 font-medium leading-tight">
                          {format(parseISO(date), 'yyyy', { locale: bg })}
                        </div>
                        <div className="text-[9px] sm:text-[10px] lg:text-xs text-gray-500 mt-1 sm:mt-1.5 font-semibold leading-tight bg-gray-100 px-1.5 py-0.5 rounded inline-block w-fit">
                          {dayBookings.length} {dayBookings.length === 1 ? 'рез.' : 'рез.'}
                        </div>
                      </div>

                      {/* Timeline Grid */}
                      <div
                        className="flex-1 relative py-2"
                        style={{ minHeight: `${minHeight}px` }}
                      >
                        {/* Time grid lines with half-hour markers */}
                        <div className="absolute inset-0 flex pointer-events-none">
                          {TIME_SLOTS.map((hour, idx) => (
                            <div
                              key={hour}
                              className={`flex-1 border-r ${idx === TIME_SLOTS.length - 1 ? 'border-r-0' : 'border-gray-200'} relative`}
                            >
                              {/* Half-hour marker */}
                              <div className="absolute left-1/2 top-0 bottom-0 w-px bg-gray-100"></div>
                            </div>
                          ))}
                        </div>

                        {/* Booking blocks */}
                        <div className="relative h-full">
                          {dayBookings.map((booking, bookingIndex) => {
                            const position = getBookingPosition(booking);
                            const verticalPos = getBookingVerticalPosition(dayBookings, bookingIndex, minHeight);
                            const colorClass = getBookingColor(bookingIndex);

                            // Calculate if this is a short booking (30 minutes or less)
                            const isShortBooking = position.duration <= 30;
                            const isMediumBooking = position.duration > 30 && position.duration <= 60;

                            return (
                              <div
                                key={booking.id}
                                className={`group absolute rounded-lg sm:rounded-xl border-2 px-1.5 sm:px-2 lg:px-3 py-2 sm:py-2.5 lg:py-3 shadow-md hover:shadow-xl transition-all duration-200 cursor-pointer ${colorClass} flex flex-col justify-center overflow-visible`}
                                style={{
                                  left: `calc(${position.left} + 0.25rem)`,
                                  width: `max(calc(${position.width} - 0.5rem), ${isShortBooking ? '80px' : isMediumBooking ? '70px' : '60px'})`,
                                  top: verticalPos.top,
                                  height: verticalPos.height,
                                  zIndex: 10,
                                }}
                                onClick={() => handleEdit(booking)}
                                title={`${booking.user_name} - ${formatDateTime(booking.start_time)} (${formatDuration(booking)})`}
                              >
                                {/* Left edge indicator showing exact start time */}
                                <div className="absolute left-0 top-0 bottom-0 w-1 sm:w-1.5 bg-current opacity-50 rounded-l-lg"></div>

                                {/* Right edge indicator showing exact end time */}
                                {booking.end_time && (
                                  <div className="absolute right-0 top-0 bottom-0 w-1 sm:w-1.5 bg-current opacity-50 rounded-r-lg"></div>
                                )}

                                {/* Duration badge for short bookings */}
                                {isShortBooking && (
                                  <div className="absolute -top-1.5 -right-1.5 bg-white border-2 border-current rounded-full px-1.5 py-0.5 text-[7px] sm:text-[8px] font-black shadow-md">
                                    {formatDuration(booking)}
                                  </div>
                                )}

                                <div className="flex items-center justify-between gap-1 h-full relative z-10">
                                  <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 flex-1">
                                    <div className={`flex-shrink-0 rounded-full bg-white shadow-md flex items-center justify-center font-extrabold ring-2 ring-current ring-opacity-30 ${
                                      isShortBooking
                                        ? 'w-5 h-5 text-[7px] sm:w-6 sm:h-6 sm:text-[8px]'
                                        : 'w-5 h-5 sm:w-6 sm:h-6 lg:w-8 lg:h-8 text-[8px] sm:text-[9px] lg:text-[10px]'
                                    }`}>
                                      {getUserInitials(booking.user_name)}
                                    </div>
                                    <div className="flex-1 min-w-0 flex flex-col justify-center gap-0.5">
                                      <div className={`font-extrabold truncate leading-tight ${
                                        isShortBooking
                                          ? 'text-[8px] sm:text-[9px]'
                                          : 'text-[9px] sm:text-[10px] lg:text-xs'
                                      }`}>
                                        {booking.user_name}
                                      </div>
                                      <div className={`font-bold leading-tight flex items-center gap-0.5 ${
                                        isShortBooking
                                          ? 'text-[7px] sm:text-[8px]'
                                          : 'text-[8px] sm:text-[9px] lg:text-[10px]'
                                      }`}>
                                        <Clock className={`inline flex-shrink-0 ${
                                          isShortBooking ? 'h-1.5 w-1.5 sm:h-2 sm:w-2' : 'h-2 w-2 sm:h-2.5 sm:w-2.5'
                                        }`} />
                                        <span className="truncate font-mono tracking-tight">
                                          <span className="text-current opacity-100">{formatTime(booking.start_time)}</span>
                                          {booking.end_time && !isShortBooking && (
                                            <>
                                              <span className="opacity-60 mx-0.5">→</span>
                                              <span className="text-current opacity-100">{formatTime(booking.end_time)}</span>
                                            </>
                                          )}
                                          {booking.end_time && isShortBooking && (
                                            <span className="hidden sm:inline">
                                              <span className="opacity-60 mx-0.5">→</span>
                                              <span className="text-current opacity-100">{formatTime(booking.end_time)}</span>
                                            </span>
                                          )}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDelete(booking.id);
                                    }}
                                    className={`opacity-0 group-hover:opacity-100 transition-all duration-200 flex-shrink-0 hover:bg-red-500 hover:text-white rounded-md hover:scale-110 bg-white/80 shadow-sm ${
                                      isShortBooking ? 'p-0.5' : 'p-0.5 sm:p-1'
                                    }`}
                                    title="Изтрий"
                                  >
                                    <Trash2 className={isShortBooking ? 'h-2 w-2 sm:h-2.5 sm:w-2.5' : 'h-2.5 w-2.5 sm:h-3 sm:w-3 lg:h-3.5 lg:w-3.5'} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        // Table View (fallback)
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 flex-1 overflow-hidden">
          <div className="overflow-auto h-full">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-0 z-10">
                <tr>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">ID</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Клиент</th>
                  <th className="hidden md:table-cell px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Начало</th>
                  <th className="hidden md:table-cell px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Край</th>
                  <th className="hidden lg:table-cell px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Продължителност</th>
                  <th className="px-3 sm:px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredBookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-gray-900 font-medium">#{booking.id}</td>
                    <td className="px-3 sm:px-6 py-3 sm:py-4">
                      <div className="flex items-center gap-2 sm:gap-3">
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-[10px] sm:text-xs font-semibold flex-shrink-0">
                          {getUserInitials(booking.user_name)}
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs sm:text-sm font-medium text-gray-900 block truncate">{booking.user_name}</span>
                          <span className="md:hidden text-[10px] sm:text-xs text-gray-500 block">{formatTime(booking.start_time)}</span>
                        </div>
                      </div>
                    </td>
                    <td className="hidden md:table-cell px-6 py-4 text-sm text-gray-700">{formatDateTime(booking.start_time)}</td>
                    <td className="hidden md:table-cell px-6 py-4 text-sm text-gray-700">
                      {booking.end_time ? formatDateTime(booking.end_time) : '-'}
                    </td>
                    <td className="hidden lg:table-cell px-6 py-4 text-sm text-gray-500 font-semibold">
                      {formatDuration(booking)}
                    </td>
                    <td className="px-3 sm:px-6 py-3 sm:py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(booking)}
                          className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-gray-100 text-gray-700 hover:bg-blue-100 hover:text-blue-700 transition-all"
                          title="Редактирай"
                        >
                          <Edit2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(booking.id)}
                          className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-all"
                          title="Изтрий"
                        >
                          <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-3 sm:p-4 lg:p-6 z-50 backdrop-blur-md">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-4 sm:px-6 lg:px-8 py-4 sm:py-5 lg:py-6 text-white flex-shrink-0">
              <div className="flex justify-between items-start gap-3">
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg sm:text-xl lg:text-2xl font-bold">
                    {isEditMode ? 'Редактиране на резервация' : 'Създаване на нова резервация'}
                  </h3>
                  <p className="text-blue-100 mt-1 sm:mt-2 text-xs sm:text-sm lg:text-base">
                    {isEditMode ? 'Обновете детайлите на резервацията по-долу' : 'Попълнете детайлите за да създадете нова резервация'}
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-white/80 hover:text-white hover:bg-white/10 transition-all p-1.5 sm:p-2 rounded-lg flex-shrink-0"
                >
                  <X className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 flex-1 overflow-y-auto">
              <div>
                <label className="block text-xs sm:text-sm font-bold text-gray-700 mb-2 sm:mb-3 flex items-center gap-2">
                  <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  Име на клиент
                </label>
                <input
                  type="text"
                  required
                  value={formData.user_name}
                  onChange={(e) => setFormData({ ...formData, user_name: e.target.value })}
                  className="w-full px-3 sm:px-4 lg:px-5 py-2.5 sm:py-3 lg:py-4 text-sm sm:text-base border-2 border-gray-200 rounded-lg sm:rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                  placeholder="Въведете име на клиент"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold text-gray-700 mb-2 sm:mb-3 flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  Дата и час на срещата
                </label>
                <input
                  type="datetime-local"
                  required
                  value={formData.start_time.replace(' ', 'T').slice(0, 16)}
                  onChange={(e) => {
                    const value = e.target.value.replace('T', ' ') + ':00';
                    setFormData({ ...formData, start_time: value });
                  }}
                  className="w-full px-3 sm:px-4 lg:px-5 py-2.5 sm:py-3 lg:py-4 text-sm sm:text-base border-2 border-gray-200 rounded-lg sm:rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                />
              </div>

              <div className="flex gap-2 sm:gap-3 lg:gap-4 pt-2 sm:pt-4 lg:pt-6">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3 lg:py-4 text-xs sm:text-sm lg:text-base font-semibold border-2 border-gray-200 rounded-lg sm:rounded-xl text-gray-700 hover:bg-gray-50 transition-all"
                >
                  Отказ
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3 lg:py-4 text-xs sm:text-sm lg:text-base font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg sm:rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl"
                >
                  {isEditMode ? 'Обнови' : 'Създай'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
