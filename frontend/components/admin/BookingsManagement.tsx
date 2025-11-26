'use client';

import { useState } from 'react';
import { Calendar } from 'lucide-react';
import { useBookingsData } from '@/hooks/useBookingsData';
import { Booking, BookingFormData, ViewMode } from '@/types/booking';
import BookingsFilter from './BookingsFilter';
import BookingsTimeline from './BookingsTimeline';
import BookingsTable from './BookingsTable';
import BookingModal from './BookingModal';

interface Props {
  token: string;
}

export default function BookingsManagement({ token }: Props) {
  const {
    isLoading,
    dateFilter,
    setDateFilter,
    filteredBookings,
    handleCreate,
    handleUpdate,
    handleDelete,
  } = useBookingsData({ token });

  const [viewMode, setViewMode] = useState<ViewMode>('timeline');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [formData, setFormData] = useState<BookingFormData>({
    start_time: '',
    user_name: '',
  });

  const openEditModal = (booking: Booking) => {
    setIsEditMode(true);
    setSelectedBooking(booking);
    setFormData({
      start_time: booking.start_time,
      user_name: booking.user_name,
    });
    setIsModalOpen(true);
  };

  const confirmDelete = async (id: number) => {
    if (!confirm('Сигурни ли сте, че искате да изтриете тази резервация?')) return;
    await handleDelete(id);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    let success = false;
    if (isEditMode && selectedBooking) {
      success = await handleUpdate(selectedBooking.id, formData);
    } else {
      success = await handleCreate(formData);
    }

    if (success) {
      setIsModalOpen(false);
    }
  };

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
      <BookingsFilter
        viewMode={viewMode}
        setViewMode={setViewMode}
        dateFilter={dateFilter}
        setDateFilter={setDateFilter}
        filteredCount={filteredBookings.length}
      />

      <div className="h-3"></div>

      {viewMode === 'timeline' ? (
        <BookingsTimeline
          bookings={filteredBookings}
          onEdit={openEditModal}
          onDelete={confirmDelete}
        />
      ) : (
        <BookingsTable
          bookings={filteredBookings}
          onEdit={openEditModal}
          onDelete={confirmDelete}
        />
      )}

      <BookingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        isEditMode={isEditMode}
        selectedBooking={selectedBooking}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
