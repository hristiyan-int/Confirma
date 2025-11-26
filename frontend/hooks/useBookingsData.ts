import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { parseISO, isAfter, isBefore, startOfDay, endOfDay } from 'date-fns';
import { useSSEMultiple } from '@/hooks/useSSE';
import { Booking, BookingFormData, DateFilter } from '@/types/booking';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

interface UseBookingsDataProps {
  token: string;
}

interface UseBookingsDataReturn {
  bookings: Booking[];
  isLoading: boolean;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  dateFilter: DateFilter;
  setDateFilter: (filter: DateFilter) => void;
  filteredBookings: Booking[];
  fetchBookings: () => Promise<void>;
  handleCreate: (formData: BookingFormData) => Promise<boolean>;
  handleUpdate: (id: number, formData: BookingFormData) => Promise<boolean>;
  handleDelete: (id: number) => Promise<boolean>;
}

export function useBookingsData({ token }: UseBookingsDataProps): UseBookingsDataReturn {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<DateFilter>({
    startDate: '',
    endDate: '',
  });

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

  useEffect(() => {
    fetchBookings();
  }, []);

  useSSEMultiple({
    'booking.created': (data: any) => {
      fetchBookings();
      toast.success(`Нова резервация: ${data.user_name}`);
    },
    'booking.updated': (data: any) => {
      fetchBookings();
      toast.success(`Резервация #${data.id} обновена`);
    },
    'booking.deleted': () => {
      fetchBookings();
      toast.success(`Резервацията е изтрита`);
    },
  }, []);

  const filteredBookings = useMemo(() => {
    let filtered = [...bookings];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (booking) =>
          booking.user_name.toLowerCase().includes(query) ||
          booking.id.toString().includes(query)
      );
    }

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

  const handleCreate = async (formData: BookingFormData): Promise<boolean> => {
    try {
      await axios.post(`${API_URL}/bookings`, formData);
      toast.success('Резервацията е създадена успешно');
      fetchBookings();
      return true;
    } catch (error: any) {
      // Get the first validation error or the main message
      const errors = error.response?.data?.errors;
      let errorMessage = error.response?.data?.message || 'Грешка при създаване на резервацията';

      if (errors) {
        // Get the first error message from validation errors
        const firstError = Object.values(errors).flat()[0] as string;
        if (firstError) {
          errorMessage = firstError;
        }
      }

      toast.error(errorMessage);
      return false;
    }
  };

  const handleUpdate = async (id: number, formData: BookingFormData): Promise<boolean> => {
    try {
      await axios.put(`${API_URL}/admin/bookings/${id}`, formData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Резервацията е обновена успешно');
      fetchBookings();
      return true;
    } catch (error: any) {
      // Get the first validation error or the main message
      const errors = error.response?.data?.errors;
      let errorMessage = error.response?.data?.message || 'Грешка при обновяване на резервацията';

      if (errors) {
        // Get the first error message from validation errors
        const firstError = Object.values(errors).flat()[0] as string;
        if (firstError) {
          errorMessage = firstError;
        }
      }

      toast.error(errorMessage);
      return false;
    }
  };

  const handleDelete = async (id: number): Promise<boolean> => {
    try {
      await axios.delete(`${API_URL}/admin/bookings/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Резервацията е изтрита успешно');
      fetchBookings();
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Грешка при изтриване на резервацията');
      return false;
    }
  };

  return {
    bookings,
    isLoading,
    searchQuery,
    setSearchQuery,
    dateFilter,
    setDateFilter,
    filteredBookings,
    fetchBookings,
    handleCreate,
    handleUpdate,
    handleDelete,
  };
}
