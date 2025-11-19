'use client';

import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { Calendar, Search, Clock, Download, User, FileText, CheckCircle } from 'lucide-react';
import { format, parseISO, isAfter, isBefore, startOfDay, endOfDay, formatDistanceToNow } from 'date-fns';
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

interface Props {
  token: string;
}

export default function BookingsHistory({ token }: Props) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState({
    startDate: '',
    endDate: '',
  });

  useEffect(() => {
    fetchHistory();

    // Listen for real-time booking events
    const handleBookingCreated = (data: any) => {
      console.log('📥 Admin History: Booking created event received:', data);
      fetchHistory();
    };

    const handleBookingUpdated = (data: any) => {
      console.log('📥 Admin History: Booking updated event received:', data);
      fetchHistory();
    };

    const handleBookingDeleted = (data: any) => {
      console.log('📥 Admin History: Booking deleted event received:', data);
      fetchHistory();
    };
  }, []);

  const fetchHistory = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get(`${API_URL}/admin/bookings/history`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setBookings(response.data.data || []);
    } catch (error: any) {
      toast.error('Грешка при зареждане на историята');
    } finally {
      setIsLoading(false);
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
        const bookingDate = parseISO(booking.created_at);
        return isAfter(bookingDate, startDate) || bookingDate.getTime() === startDate.getTime();
      });
    }

    if (dateFilter.endDate) {
      const endDate = endOfDay(parseISO(dateFilter.endDate));
      filtered = filtered.filter((booking) => {
        const bookingDate = parseISO(booking.created_at);
        return isBefore(bookingDate, endDate) || bookingDate.getTime() === endDate.getTime();
      });
    }

    // Sort by created_at descending (newest first)
    filtered.sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();
      return dateB - dateA;
    });

    return filtered;
  }, [bookings, searchQuery, dateFilter]);

  const getEventIcon = (booking: Booking) => {
    // Determine event type based on booking status
    const now = new Date();
    const bookingTime = parseISO(booking.start_time);

    if (bookingTime < now) {
      return { icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100', label: 'Завършена' };
    }
    return { icon: Calendar, color: 'text-blue-600', bg: 'bg-blue-100', label: 'Създадена' };
  };

  const formatDateTime = (dateTimeString: string) => {
    try {
      return format(parseISO(dateTimeString), 'dd MMM yyyy, HH:mm', { locale: bg });
    } catch {
      return dateTimeString;
    }
  };

  const formatRelativeTime = (dateTimeString: string) => {
    try {
      return formatDistanceToNow(parseISO(dateTimeString), { addSuffix: true, locale: bg });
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
      return `${minutes} минути`;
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

  const exportToCSV = () => {
    const headers = ['ID', 'Клиент', 'Дата на резервация', 'Време', 'Продължителност (мин)', 'Създадена на'];
    const rows = filteredBookings.map(booking => [
      booking.id,
      booking.user_name,
      format(parseISO(booking.start_time), 'dd MMM yyyy', { locale: bg }),
      format(parseISO(booking.start_time), 'HH:mm'),
      calculateDuration(booking),
      formatDateTime(booking.created_at)
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `booking-history-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
    toast.success('Историята е експортирана успешно');
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <FileText className="h-8 w-8 text-blue-600" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col px-4 sm:px-6 lg:px-8">
      {/* Top Header Bar */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 mb-6">
        <div className="px-4 sm:px-6 py-4">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            {/* Left side - Title and export */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <FileText className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Одит лог</h2>
                  <p className="text-xs text-gray-500">Пълна история на резервациите</p>
                </div>
              </div>

              <button
                onClick={exportToCSV}
                className="ml-4 flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-lg transition-all"
              >
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">Експорт</span>
              </button>
            </div>

            {/* Right side - Search */}
            <div className="relative w-full lg:min-w-[320px] lg:max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Търсене по име или ID..."
                className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-gray-50"
              />
            </div>
          </div>

          {/* Filters Bar */}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {/* Date Range */}
            <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg border border-gray-200">
              <Calendar className="h-4 w-4 text-gray-500 flex-shrink-0" />
              <input
                type="date"
                value={dateFilter.startDate}
                onChange={(e) => setDateFilter({ ...dateFilter, startDate: e.target.value })}
                className="bg-transparent text-xs sm:text-sm text-gray-700 outline-none w-28"
              />
              <span className="text-gray-400">→</span>
              <input
                type="date"
                value={dateFilter.endDate}
                onChange={(e) => setDateFilter({ ...dateFilter, endDate: e.target.value })}
                className="bg-transparent text-xs sm:text-sm text-gray-700 outline-none w-28"
              />
            </div>

            {/* Clear Filters */}
            {(searchQuery || dateFilter.startDate || dateFilter.endDate) && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setDateFilter({ startDate: '', endDate: '' });
                }}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 font-medium hover:bg-gray-100 rounded-lg transition-all"
              >
                Изчисти филтрите
              </button>
            )}

            {/* Stats */}
            <div className="ml-auto flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-lg">
              <span className="text-xs font-medium text-gray-600">Общо записи:</span>
              <span className="text-sm font-bold text-blue-600">{filteredBookings.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Audit Log Content */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 flex-1 overflow-hidden">
        {filteredBookings.length === 0 ? (
          <div className="flex-1 flex items-center justify-center h-full">
            <div className="text-center py-16">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gray-100 mb-4">
                <FileText className="h-10 w-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Няма намерени записи</h3>
              <p className="text-sm text-gray-500">
                {bookings.length === 0
                  ? 'Все още няма история на резервации.'
                  : 'Опитайте да промените филтрите.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-auto h-full">
            {/* Audit Log Entries */}
            <div className="divide-y divide-gray-100">
              {filteredBookings.map((booking, index) => {
                const eventInfo = getEventIcon(booking);
                const EventIcon = eventInfo.icon;

                return (
                  <div
                    key={booking.id}
                    className="group hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex gap-4 p-4 sm:p-6">
                      {/* Timeline Dot and Line */}
                      <div className="flex flex-col items-center">
                        <div className={`flex items-center justify-center w-10 h-10 rounded-full ${eventInfo.bg} ring-4 ring-white`}>
                          <EventIcon className={`h-5 w-5 ${eventInfo.color}`} />
                        </div>
                        {index !== filteredBookings.length - 1 && (
                          <div className="w-0.5 flex-1 bg-gray-200 mt-2"></div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        {/* Header */}
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${eventInfo.bg} ${eventInfo.color}`}>
                                {eventInfo.label}
                              </span>
                              <span className="text-sm font-semibold text-gray-900">
                                Резервация #{booking.id}
                              </span>
                            </div>
                            <p className="text-xs text-gray-500">
                              {formatRelativeTime(booking.created_at)}
                              <span className="mx-2">•</span>
                              {formatDateTime(booking.created_at)}
                            </p>
                          </div>
                        </div>

                        {/* Details Card */}
                        <div className="bg-gray-50 rounded-xl border border-gray-200 p-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {/* Client */}
                            <div className="flex items-start gap-3">
                              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-sm font-semibold shadow-sm">
                                {getUserInitials(booking.user_name)}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs text-gray-500 mb-0.5">Клиент</p>
                                <p className="text-sm font-semibold text-gray-900 truncate">
                                  {booking.user_name}
                                </p>
                              </div>
                            </div>

                            {/* Date & Time */}
                            <div>
                              <p className="text-xs text-gray-500 mb-0.5 flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                Дата и час
                              </p>
                              <p className="text-sm font-semibold text-gray-900">
                                {formatDateTime(booking.start_time)}
                              </p>
                            </div>

                            {/* Duration */}
                            <div>
                              <p className="text-xs text-gray-500 mb-0.5 flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                Продължителност
                              </p>
                              <p className="text-sm font-semibold text-gray-900">
                                {formatDuration(booking)}
                              </p>
                            </div>

                            {/* Status */}
                            <div>
                              <p className="text-xs text-gray-500 mb-0.5">Статус</p>
                              <p className="text-sm font-semibold text-gray-900">
                                {parseISO(booking.start_time) < new Date() ? (
                                  <span className="inline-flex items-center gap-1 text-green-600">
                                    <CheckCircle className="h-4 w-4" />
                                    Завършена
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-blue-600">
                                    <Clock className="h-4 w-4" />
                                    Предстояща
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Metadata Footer */}
                        <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            Системна операция
                          </span>
                          <span>•</span>
                          <span>ID: {booking.id}</span>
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
    </div>
  );
}
