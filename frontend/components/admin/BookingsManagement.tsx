'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { Calendar, Search, Clock, Filter, Grid3x3, Table2, Plus, X, User, Edit2, Trash2 } from 'lucide-react';
import { format, parseISO, isAfter, isBefore, startOfDay, endOfDay } from 'date-fns';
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
  }, []);

  // Listen for real-time booking events via SSE
  useSSEMultiple({
    'booking.created': (data: any) => {
      fetchBookings();
      toast.success(`Нова резервация: ${data.user_name}`);
    },
    'booking.updated': (data: any) => {
      fetchBookings();
      toast.success(`Резервация #${data.id} обновена`);
    },
    'booking.deleted': (data: any) => {
      fetchBookings();
      toast.success(`Резервацията е изтрита`);
    },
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

    // Calculate position using pixel-based positioning for precise display
    const hoursFromStart = hour - WORK_START_HOUR;
    const fractionalHour = minute / 60;
    const totalHoursFromStart = hoursFromStart + fractionalHour;

    // Calculate left position in pixels
    const leftPx = totalHoursFromStart * TIME_SLOT_WIDTH;

    // Calculate duration from start_time and end_time
    let duration = 30; // default in minutes
    if (booking.end_time) {
      const endTime = parseISO(booking.end_time);
      duration = Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60));
    } else if (booking.duration) {
      duration = booking.duration;
    }

    // Convert duration to hours and calculate width in pixels
    const durationInHours = duration / 60;
    const widthPx = durationInHours * TIME_SLOT_WIDTH;

    return {
      left: `${Math.max(0, leftPx)}px`,
      width: `${Math.max(40, widthPx)}px`,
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
      'bg-gradient-to-br from-blue-200/90 to-blue-300/90 text-blue-900 border-blue-400/60 hover:from-blue-300 hover:to-blue-400 backdrop-blur-sm',
      'bg-gradient-to-br from-purple-200/90 to-purple-300/90 text-purple-900 border-purple-400/60 hover:from-purple-300 hover:to-purple-400 backdrop-blur-sm',
      'bg-gradient-to-br from-cyan-200/90 to-cyan-300/90 text-cyan-900 border-cyan-400/60 hover:from-cyan-300 hover:to-cyan-400 backdrop-blur-sm',
      'bg-gradient-to-br from-teal-200/90 to-teal-300/90 text-teal-900 border-teal-400/60 hover:from-teal-300 hover:to-teal-400 backdrop-blur-sm',
      'bg-gradient-to-br from-emerald-200/90 to-emerald-300/90 text-emerald-900 border-emerald-400/60 hover:from-emerald-300 hover:to-emerald-400 backdrop-blur-sm',
      'bg-gradient-to-br from-rose-200/90 to-rose-300/90 text-rose-900 border-rose-400/60 hover:from-rose-300 hover:to-rose-400 backdrop-blur-sm',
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

  // Fixed width per time slot for precise positioning
  const TIME_SLOT_WIDTH = 140; // pixels per hour

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex justify-center items-center bg-gradient-to-br from-[#C5DFF8] via-[#D6E9F5] to-[#E8F3F8]">
        <div className="relative">
          <div className="animate-spin rounded-full h-20 w-20 border-b-4 border-blue-500"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <Calendar className="h-10 w-10 text-blue-500" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8 py-4">
      {/* Controls Section - Glass Morphism */}
      <div className="bg-white/70 backdrop-blur-xl rounded-2xl shadow-lg border border-white/50 py-5 px-4 sm:py-6 sm:px-6 lg:py-7 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(auto,max-content)_1fr_minmax(auto,max-content)] items-stretch gap-3 sm:gap-4 lg:gap-5 w-full">
          {/* View Mode Buttons */}
          <div className="flex items-stretch gap-2 justify-start md:justify-start">
            <button
              onClick={() => setViewMode('timeline')}
              className={`flex items-center gap-2 rounded-xl transition-all duration-300 whitespace-nowrap flex-1 sm:flex-none justify-center h-full px-4 py-2.5 font-bold text-sm ${
                viewMode === 'timeline'
                  ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/30'
                  : 'bg-white/50 backdrop-blur-sm text-slate-600 hover:bg-white/80 border border-white/50'
              }`}
            >
              <Grid3x3 className="w-5 h-5 flex-shrink-0" />
              <span className="hidden md:inline">График</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-2 rounded-xl transition-all duration-300 whitespace-nowrap flex-1 sm:flex-none justify-center h-full px-4 py-2.5 font-bold text-sm ${
                viewMode === 'table'
                  ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/30'
                  : 'bg-white/50 backdrop-blur-sm text-slate-600 hover:bg-white/80 border border-white/50'
              }`}
            >
              <Table2 className="w-5 h-5 flex-shrink-0" />
              <span className="hidden md:inline">Таблица</span>
            </button>
          </div>

          {/* Date Filters - Takes all available space in center */}
          <div className="flex items-stretch justify-between gap-2 md:gap-3 lg:gap-5 md:px-1 lg:px-2 xl:px-8">
            <div
              className="rounded-xl cursor-pointer flex-1 bg-white/60 backdrop-blur-sm border border-white/50 hover:bg-white/80 transition-all duration-200 px-3 py-2.5 shadow-sm"
              onClick={() => {
                startDateRef.current?.showPicker?.();
                startDateRef.current?.focus();
              }}
            >
              <div className="flex flex-col gap-0.5 justify-center items-center h-full">
                <span className="text-[9px] sm:text-[10px] font-bold text-blue-500/70 uppercase tracking-wider leading-tight text-center">От дата</span>
                <div className="text-xs md:text-sm lg:text-base font-bold text-slate-800 whitespace-nowrap leading-tight text-center">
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
              className="rounded-xl cursor-pointer flex-1 bg-white/60 backdrop-blur-sm border border-white/50 hover:bg-white/80 transition-all duration-200 px-3 py-2.5 shadow-sm"
              onClick={() => {
                endDateRef.current?.showPicker?.();
                endDateRef.current?.focus();
              }}
            >
              <div className="flex flex-col gap-0.5 justify-center items-center h-full">
                <span className="text-[9px] sm:text-[10px] font-bold text-blue-500/70 uppercase tracking-wider leading-tight text-center">До дата</span>
                <div className="text-xs md:text-sm lg:text-base font-bold text-slate-800 whitespace-nowrap leading-tight text-center">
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
            <div className="hidden lg:flex items-center gap-2 rounded-xl h-full bg-gradient-to-r from-blue-500 to-cyan-500 text-white px-3 py-2.5 shadow-lg shadow-blue-500/20">
              <Clock className="w-5 h-5 flex-shrink-0" />
              <div className="flex flex-col gap-0.5 justify-center">
                <div className="text-[8px] font-semibold opacity-80 tracking-wide whitespace-nowrap leading-tight">РАБОТНО ВРЕМЕ</div>
                <div className="text-sm font-bold leading-tight whitespace-nowrap">9:00—18:00</div>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl flex-1 md:flex-none justify-center md:justify-start h-full bg-white/60 backdrop-blur-sm border border-white/50 px-3 py-2.5 shadow-sm">
              <Calendar className="w-5 h-5 flex-shrink-0 text-blue-500" />
              <div className="flex flex-col gap-0.5 justify-center">
                <div className="hidden sm:block text-[8px] font-semibold text-blue-500/70 tracking-wide whitespace-nowrap leading-tight">РЕЗЕРВАЦИИ</div>
                <div className="text-xl sm:text-2xl font-bold leading-none text-slate-800">{filteredBookings.length}</div>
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
      <div className="h-3"></div>

      {/* Main Content */}
      {viewMode === 'timeline' ? (
        <div className="bg-white/70 backdrop-blur-xl rounded-2xl shadow-lg border border-white/50 flex-1 flex flex-col overflow-hidden">
          {groupedBookings.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center py-16 px-4">
                <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-blue-50 mb-4">
                  <Calendar className="h-8 w-8 sm:h-10 sm:w-10 text-blue-400" />
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-slate-800 mb-2">Няма намерени резервации</h3>
                <p className="text-xs sm:text-sm text-slate-500">
                  {bookings.length === 0
                    ? 'Създайте нова резервация, за да започнете.'
                    : 'Опитайте да промените филтрите.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Timeline Header */}
              <div className="flex border-b border-blue-200/50 bg-gradient-to-b from-white/80 to-blue-50/50 sticky top-0 z-20">
                <div className="w-28 sm:w-32 lg:w-36 flex-shrink-0 px-3 sm:px-4 py-3 sm:py-4 border-r border-blue-200/50 bg-white/50">
                  <span className="text-[10px] sm:text-xs font-bold text-blue-600/70 uppercase tracking-wider">Дата</span>
                </div>
                <div className="flex-1 overflow-x-auto">
                  <div className="flex" style={{ minWidth: `${TIME_SLOTS.length * TIME_SLOT_WIDTH}px` }}>
                    {TIME_SLOTS.map((hour, idx) => (
                      <div
                        key={hour}
                        className={`py-3 sm:py-4 text-center border-r ${idx === TIME_SLOTS.length - 1 ? 'border-r-0' : 'border-blue-200/30'} relative flex-shrink-0`}
                        style={{ width: `${TIME_SLOT_WIDTH}px` }}
                      >
                        <span className="text-xs sm:text-sm font-bold text-slate-700 whitespace-nowrap">
                          {hour}:00
                        </span>
                        {/* Half-hour marker */}
                        <div className="absolute left-1/2 bottom-0 -translate-x-px w-px h-2 bg-blue-300/50"></div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Timeline Body */}
              <div className="flex-1 overflow-auto scrollbar-thin scrollbar-thumb-blue-300 scrollbar-track-blue-50">
                {groupedBookings.map(([date, dayBookings]) => {
                  // Calculate max lanes needed for this day
                  let maxLanes = 1;
                  dayBookings.forEach((_, index) => {
                    const verticalPos = getBookingVerticalPosition(dayBookings, index, 100);
                    maxLanes = Math.max(maxLanes, verticalPos.totalLanes);
                  });

                  // Calculate dynamic row height based on number of lanes (responsive)
                  const baseHeight = 80; // Base height per lane
                  const minHeight = Math.max(100, baseHeight * maxLanes);

                  return (
                    <div key={date} className="flex border-b border-blue-100/50 hover:bg-blue-50/30 transition-all duration-200">
                      {/* Date Label */}
                      <div className="w-28 sm:w-32 lg:w-36 flex-shrink-0 px-3 sm:px-4 py-4 sm:py-5 border-r border-blue-200/50 flex flex-col justify-center bg-white/30">
                        <div className="text-sm sm:text-base font-bold text-slate-800 leading-tight">
                          {format(parseISO(date), 'dd MMM', { locale: bg })}
                        </div>
                        <div className="text-[10px] sm:text-xs text-slate-500 mt-0.5 font-medium leading-tight">
                          {format(parseISO(date), 'yyyy', { locale: bg })}
                        </div>
                        <div className="text-[10px] sm:text-xs text-blue-600 mt-2 font-bold leading-tight bg-blue-100/50 px-2 py-1 rounded-md inline-block w-fit">
                          {dayBookings.length} {dayBookings.length === 1 ? 'рез.' : 'рез.'}
                        </div>
                      </div>

                      {/* Timeline Grid */}
                      <div className="flex-1 overflow-x-auto">
                        <div
                          className="relative py-3"
                          style={{ minHeight: `${minHeight}px`, minWidth: `${TIME_SLOTS.length * TIME_SLOT_WIDTH}px` }}
                        >
                          {/* Time grid lines with half-hour markers */}
                          <div className="absolute inset-0 flex pointer-events-none">
                            {TIME_SLOTS.map((hour, idx) => (
                              <div
                                key={hour}
                                className={`border-r ${idx === TIME_SLOTS.length - 1 ? 'border-r-0' : 'border-blue-100/50'} relative flex-shrink-0`}
                                style={{ width: `${TIME_SLOT_WIDTH}px` }}
                              >
                                {/* Half-hour marker */}
                                <div className="absolute left-1/2 top-0 bottom-0 w-px bg-blue-50"></div>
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
                                className={`group absolute rounded-xl border-2 px-3 py-2.5 shadow-lg hover:shadow-xl transition-all duration-200 cursor-pointer ${colorClass} flex flex-col justify-center overflow-visible hover:scale-[1.02] hover:z-20`}
                                style={{
                                  left: `calc(${position.left} + 4px)`,
                                  width: `calc(${position.width} - 8px)`,
                                  top: `calc(${verticalPos.top} + 4px)`,
                                  height: `calc(${verticalPos.height} - 8px)`,
                                  zIndex: 10,
                                  minWidth: isShortBooking ? '90px' : isMediumBooking ? '100px' : '80px',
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
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        // Table View (fallback)
        <div className="bg-white/70 backdrop-blur-xl rounded-2xl shadow-lg border border-white/50 flex-1 overflow-hidden">
          <div className="overflow-auto h-full">
            <table className="min-w-full divide-y divide-blue-100/50">
              <thead className="bg-white/50 sticky top-0 z-10">
                <tr>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-bold text-blue-600/70 uppercase tracking-wider">ID</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-bold text-blue-600/70 uppercase tracking-wider">Клиент</th>
                  <th className="hidden md:table-cell px-6 py-3 text-left text-xs font-bold text-blue-600/70 uppercase tracking-wider">Начало</th>
                  <th className="hidden md:table-cell px-6 py-3 text-left text-xs font-bold text-blue-600/70 uppercase tracking-wider">Край</th>
                  <th className="hidden lg:table-cell px-6 py-3 text-left text-xs font-bold text-blue-600/70 uppercase tracking-wider">Продължителност</th>
                  <th className="px-3 sm:px-6 py-3 text-right text-xs font-bold text-blue-600/70 uppercase tracking-wider">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {filteredBookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-blue-50/50 transition-colors">
                    <td className="px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-slate-800 font-medium">#{booking.id}</td>
                    <td className="px-3 sm:px-6 py-3 sm:py-4">
                      <div className="flex items-center gap-2 sm:gap-3">
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white text-[10px] sm:text-xs font-semibold flex-shrink-0 shadow-md">
                          {getUserInitials(booking.user_name)}
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs sm:text-sm font-medium text-slate-800 block truncate">{booking.user_name}</span>
                          <span className="md:hidden text-[10px] sm:text-xs text-slate-500 block">{formatTime(booking.start_time)}</span>
                        </div>
                      </div>
                    </td>
                    <td className="hidden md:table-cell px-6 py-4 text-sm text-slate-600">{formatDateTime(booking.start_time)}</td>
                    <td className="hidden md:table-cell px-6 py-4 text-sm text-slate-600">
                      {booking.end_time ? formatDateTime(booking.end_time) : '-'}
                    </td>
                    <td className="hidden lg:table-cell px-6 py-4 text-sm text-slate-500 font-semibold">
                      {formatDuration(booking)}
                    </td>
                    <td className="px-3 sm:px-6 py-3 sm:py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(booking)}
                          className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-white/60 text-slate-600 hover:bg-blue-100 hover:text-blue-600 transition-all shadow-sm"
                          title="Редактирай"
                        >
                          <Edit2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(booking.id)}
                          className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 transition-all shadow-sm"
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 sm:p-4 lg:p-6 z-50 backdrop-blur-md">
          <div className="bg-white/95 backdrop-blur-xl rounded-2xl sm:rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[90vh] flex flex-col border border-white/50">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-500 to-cyan-500 px-4 sm:px-6 lg:px-8 py-4 sm:py-5 lg:py-6 text-white flex-shrink-0">
              <div className="flex justify-between items-start gap-3">
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg sm:text-xl lg:text-2xl font-bold">
                    {isEditMode ? 'Редактиране на резервация' : 'Създаване на нова резервация'}
                  </h3>
                  <p className="text-white/80 mt-1 sm:mt-2 text-xs sm:text-sm lg:text-base">
                    {isEditMode ? 'Обновете детайлите на резервацията по-долу' : 'Попълнете детайлите за да създадете нова резервация'}
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-white/80 hover:text-white hover:bg-white/20 transition-all p-1.5 sm:p-2 rounded-lg flex-shrink-0"
                >
                  <X className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 flex-1 overflow-y-auto">
              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-2 sm:mb-3 flex items-center gap-2">
                  <User className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-500" />
                  Име на клиент
                </label>
                <input
                  type="text"
                  required
                  value={formData.user_name}
                  onChange={(e) => setFormData({ ...formData, user_name: e.target.value })}
                  className="w-full px-3 sm:px-4 lg:px-5 py-2.5 sm:py-3 lg:py-4 text-sm sm:text-base border-2 border-blue-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-all bg-white/50"
                  placeholder="Въведете име на клиент"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-2 sm:mb-3 flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-500" />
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
                  className="w-full px-3 sm:px-4 lg:px-5 py-2.5 sm:py-3 lg:py-4 text-sm sm:text-base border-2 border-blue-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-all bg-white/50"
                />
              </div>

              <div className="flex gap-2 sm:gap-3 lg:gap-4 pt-2 sm:pt-4 lg:pt-6">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3 lg:py-4 text-xs sm:text-sm lg:text-base font-semibold border-2 border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition-all"
                >
                  Отказ
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3 lg:py-4 text-xs sm:text-sm lg:text-base font-semibold bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl hover:from-blue-600 hover:to-cyan-600 transition-all shadow-lg shadow-blue-500/30 hover:shadow-xl"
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
