'use client';

import { useState, useMemo, useRef } from 'react';
import { Plus } from 'lucide-react';
import { useAdminDashboard } from '@/hooks/useAdminDashboard';
import Loading from '@/components/Loading';
import { useAdminStore } from '@/store/adminStore';
import { adminStyles, rv, gradientBg } from '@/lib/admin-styles';
import AdminHeader from '@/components/admin/AdminHeader';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminLogoutModal from '@/components/admin/AdminLogoutModal';
import AdminDeleteModal from '@/components/admin/AdminDeleteModal';
import AdminDashboardStats from '@/components/admin/AdminDashboardStats';
import AdminScheduleGraph from '@/components/admin/AdminScheduleGraph';
import AdminBookingInfoModal from '@/components/admin/AdminBookingInfoModal';
import AdminDownloadDialog from '@/components/admin/AdminDownloadDialog';
import AdminBookingModal from '@/components/admin/AdminBookingModal';
import { format, parseISO, startOfWeek, addDays, isToday, isAfter, isBefore, eachDayOfInterval } from 'date-fns';
import { bg } from 'date-fns/locale';
import { DateFilter, Booking } from '@/types/admin';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Toaster } from 'react-hot-toast';

export default function AdminDashboard() {
  const { user, sidebarCollapsed, setSidebarCollapsed } = useAdminStore();
  const [selectedWeekStart, setSelectedWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [viewingBooking, setViewingBooking] = useState<Booking | null>(null);
  const [isModalClosing, setIsModalClosing] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isCustomPeriod, setIsCustomPeriod] = useState(false);
  const [dateFilter, setDateFilter] = useState<DateFilter>({ startDate: '', endDate: '' });
  const [showDownloadDialog, setShowDownloadDialog] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const graphRef = useRef<HTMLDivElement>(null);

  const closeBookingModal = () => {
    setIsModalClosing(true);
    setTimeout(() => {
      setViewingBooking(null);
      setIsModalClosing(false);
    }, 200);
  };

  const {
    bookings,
    isLoading,
    isModalOpen,
    setIsModalOpen,
    isEditMode,
    formData,
    setFormData,
    isLogoutModalOpen,
    setIsLogoutModalOpen,
    isDeleteModalOpen,
    setIsDeleteModalOpen,
    screenSize,
    isAuthenticated,
    highlightedIds,
    handleLogoutClick,
    handleLogoutConfirm,
    handleCreate,
    handleDelete,
    handleDeleteConfirm,
    handleSubmit,
    hasHydrated,
  } = useAdminDashboard();


  // Generate days for the schedule (week or custom range)
  const displayDays = useMemo(() => {
    if (isCustomPeriod && dateFilter.startDate && dateFilter.endDate) {
      const start = parseISO(dateFilter.startDate);
      const end = parseISO(dateFilter.endDate);
      return eachDayOfInterval({ start, end });
    }
    return Array.from({ length: 7 }, (_, i) => addDays(selectedWeekStart, i));
  }, [selectedWeekStart, isCustomPeriod, dateFilter.startDate, dateFilter.endDate]);

  // Get current active booking (started but not ended yet)
  const activeBooking = useMemo(() => {
    const now = new Date();
    return bookings.find(booking => {
      const start = parseISO(booking.start_time);
      let end: Date;
      if (booking.end_time) {
        end = parseISO(booking.end_time);
      } else {
        end = new Date(start.getTime() + (booking.duration || 30) * 60000);
      }
      return isToday(start) && isBefore(start, now) && isAfter(end, now);
    }) || null;
  }, [bookings]);

  // Get upcoming bookings (today's bookings that haven't started yet)
  const upcomingBookings = useMemo(() => {
    const now = new Date();
    return bookings
      .filter(booking => {
        const bookingDate = parseISO(booking.start_time);
        return isToday(bookingDate) && isAfter(bookingDate, now);
      })
      .sort((a, b) => parseISO(a.start_time).getTime() - parseISO(b.start_time).getTime());
  }, [bookings]);

  // Calculate room utilization rate for today (8:30 - 18:00 = 570 minutes)
  const utilizationRate = useMemo(() => {
    const totalWorkingMinutes = 570;
    const todayBookings = bookings.filter(booking => isToday(parseISO(booking.start_time)));
    const bookedMinutes = todayBookings.reduce((total, booking) => {
      const start = parseISO(booking.start_time);
      let end: Date;
      if (booking.end_time) {
        end = parseISO(booking.end_time);
      } else {
        end = new Date(start.getTime() + (booking.duration || 30) * 60000);
      }
      const durationMinutes = Math.round((end.getTime() - start.getTime()) / 60000);
      return total + durationMinutes;
    }, 0);
    return Math.min(Math.round((bookedMinutes / totalWorkingMinutes) * 100), 100);
  }, [bookings]);

  // Calculate average booking duration
  const averageDuration = useMemo(() => {
    if (bookings.length === 0) return '—';
    const totalMinutes = bookings.reduce((total, booking) => {
      const start = parseISO(booking.start_time);
      let end: Date;
      if (booking.end_time) {
        end = parseISO(booking.end_time);
      } else {
        end = new Date(start.getTime() + (booking.duration || 30) * 60000);
      }
      const durationMinutes = Math.round((end.getTime() - start.getTime()) / 60000);
      return total + durationMinutes;
    }, 0);
    const avgMinutes = Math.round(totalMinutes / bookings.length);
    const hours = Math.floor(avgMinutes / 60);
    const minutes = avgMinutes % 60;
    if (hours > 0 && minutes > 0) return `${hours}ч ${minutes}м`;
    if (hours > 0) return `${hours}ч`;
    return `${minutes}м`;
  }, [bookings]);

  // Get bookings for a specific day
  const getBookingsForDay = (day: Date) => {
    return bookings.filter(booking => {
      const bookingDate = parseISO(booking.start_time);
      return bookingDate.toDateString() === day.toDateString();
    });
  };

  const navigatePeriod = (direction: 'prev' | 'next') => {
    if (isCustomPeriod && dateFilter.startDate && dateFilter.endDate) {
      const start = parseISO(dateFilter.startDate);
      const end = parseISO(dateFilter.endDate);
      const duration = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      const shift = direction === 'next' ? duration : -duration;
      setDateFilter({
        startDate: format(addDays(start, shift), 'yyyy-MM-dd'),
        endDate: format(addDays(end, shift), 'yyyy-MM-dd'),
      });
    } else {
      setSelectedWeekStart(prev => addDays(prev, direction === 'next' ? 7 : -7));
    }
  };

  const handleThisWeekClick = () => {
    setSelectedWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));
    setIsCustomPeriod(false);
    setDateFilter({ startDate: '', endDate: '' });
  };

  const handleDateFilterChange = (filter: DateFilter) => {
    setDateFilter(filter);
    if (filter.startDate && filter.endDate) {
      setIsCustomPeriod(true);
    }
  };

  // Export to Excel
  const exportToExcel = () => {
    setIsExporting(true);
    try {
      const excelData: any[] = [];
      displayDays.forEach(day => {
        const dayBookings = getBookingsForDay(day);
        const dateStr = format(day, 'dd.MM.yyyy (EEEE)', { locale: bg });
        if (dayBookings.length === 0) {
          excelData.push({
            'Дата': dateStr,
            'Брой резервации': 0,
            'Име': '—',
            'Начало': '—',
            'Край': '—',
            'Продължителност': '—',
          });
        } else {
          const sortedBookings = [...dayBookings].sort((a, b) =>
            parseISO(a.start_time).getTime() - parseISO(b.start_time).getTime()
          );
          sortedBookings.forEach((booking, index) => {
            const startTime = parseISO(booking.start_time);
            const endTime = booking.end_time
              ? parseISO(booking.end_time)
              : new Date(startTime.getTime() + (booking.duration || 30) * 60000);
            const durationMinutes = Math.round((endTime.getTime() - startTime.getTime()) / 60000);
            const hours = Math.floor(durationMinutes / 60);
            const minutes = durationMinutes % 60;
            excelData.push({
              'Дата': index === 0 ? dateStr : '',
              'Брой резервации': index === 0 ? sortedBookings.length : '',
              'Име': booking.user_name,
              'Начало': format(startTime, 'HH:mm'),
              'Край': format(endTime, 'HH:mm'),
              'Продължителност': hours > 0 && minutes > 0 ? `${hours}h ${minutes}m` : hours > 0 ? `${hours}h` : `${minutes}m`,
            });
          });
        }
      });
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(excelData);
      ws['!cols'] = [
        { wch: 28 }, { wch: 18 }, { wch: 20 }, { wch: 10 }, { wch: 10 }, { wch: 15 },
      ];
      XLSX.utils.book_append_sheet(wb, ws, 'Programa');
      const periodStart = isCustomPeriod && dateFilter.startDate
        ? format(parseISO(dateFilter.startDate), 'dd-MM-yyyy')
        : format(selectedWeekStart, 'dd-MM-yyyy');
      const periodEnd = isCustomPeriod && dateFilter.endDate
        ? format(parseISO(dateFilter.endDate), 'dd-MM-yyyy')
        : format(addDays(selectedWeekStart, 6), 'dd-MM-yyyy');
      XLSX.writeFile(wb, `Programa_${periodStart}_${periodEnd}.xlsx`);
    } finally {
      setIsExporting(false);
      setShowDownloadDialog(false);
    }
  };

  // Export to PDF
  const exportToPDF = async () => {
    if (!graphRef.current) return;
    setIsExporting(true);

    // Helper to truncate text with ellipsis based on container width
    const truncateForPDF = (text: string, containerWidth: number) => {
      // Estimate ~8px per character at the font size used
      const charWidth = 8;
      const padding = 16; // Account for container padding
      const maxChars = Math.max(2, Math.floor((containerWidth - padding) / charWidth));

      if (text.length <= maxChars) return text;
      if (maxChars <= 2) return text.substring(0, 1) + '…';
      return text.substring(0, maxChars - 1) + '…';
    };

    // Store original labels and apply truncation for PDF
    const labels = graphRef.current.querySelectorAll('[data-booking-label]');
    const bars = graphRef.current.querySelectorAll('[data-booking-bar]');
    const originalTexts: string[] = [];

    labels.forEach((label, index) => {
      const el = label as HTMLElement;
      originalTexts[index] = el.textContent || '';
      const parentBar = el.closest('[data-booking-bar]') as HTMLElement;
      if (parentBar) {
        const barWidth = parentBar.offsetWidth;
        el.textContent = truncateForPDF(originalTexts[index], barWidth);
      }
      // Allow label overflow and add padding for descenders
      el.style.overflow = 'visible';
      el.style.paddingBottom = '2px';
    });

    // Temporarily allow overflow so text isn't clipped vertically
    bars.forEach((bar) => {
      (bar as HTMLElement).style.overflow = 'visible';
    });

    try {
      // Wait for text changes to render
      await new Promise(resolve => setTimeout(resolve, 50));

      const canvas = await html2canvas(graphRef.current, {
        scale: 3,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        width: graphRef.current.scrollWidth,
        height: graphRef.current.scrollHeight,
      });
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
      });
      const pageWidth = 297;
      const pageHeight = 210;
      const margin = 5;
      const availableWidth = pageWidth - (margin * 2);
      const availableHeight = pageHeight - (margin * 2);
      const imgAspectRatio = canvas.width / canvas.height;
      const pageAspectRatio = availableWidth / availableHeight;
      let finalWidth, finalHeight;
      if (imgAspectRatio > pageAspectRatio) {
        finalWidth = availableWidth;
        finalHeight = availableWidth / imgAspectRatio;
      } else {
        finalHeight = availableHeight;
        finalWidth = availableHeight * imgAspectRatio;
      }
      const xOffset = (pageWidth - finalWidth) / 2;
      const yOffset = (pageHeight - finalHeight) / 2;
      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', xOffset, yOffset, finalWidth, finalHeight);
      const fileStart = isCustomPeriod && dateFilter.startDate
        ? format(parseISO(dateFilter.startDate), 'dd-MM-yyyy')
        : format(selectedWeekStart, 'dd-MM-yyyy');
      const fileEnd = isCustomPeriod && dateFilter.endDate
        ? format(parseISO(dateFilter.endDate), 'dd-MM-yyyy')
        : format(addDays(selectedWeekStart, 6), 'dd-MM-yyyy');
      pdf.save(`Programa_${fileStart}_${fileEnd}.pdf`);
    } finally {
      // Restore original label texts and styles
      labels.forEach((label, index) => {
        const el = label as HTMLElement;
        el.textContent = originalTexts[index];
        el.style.overflow = 'hidden';
        el.style.paddingBottom = '';
      });
      // Restore overflow hidden on bars
      bars.forEach((bar) => {
        (bar as HTMLElement).style.overflow = 'hidden';
      });
      setIsExporting(false);
      setShowDownloadDialog(false);
    }
  };

  const getPeriodText = () => {
    if (isCustomPeriod && dateFilter.startDate && dateFilter.endDate) {
      return `${format(parseISO(dateFilter.startDate), 'dd MMM yyyy', { locale: bg })} - ${format(parseISO(dateFilter.endDate), 'dd MMM yyyy', { locale: bg })}`;
    }
    return `${format(selectedWeekStart, 'dd MMM yyyy', { locale: bg })} - ${format(addDays(selectedWeekStart, 6), 'dd MMM yyyy', { locale: bg })}`;
  };

  // Wait for hydration before showing content
  if (!hasHydrated || !isAuthenticated) {
    return null;
  }

  if (isLoading) {
    return <Loading />;
  }

  return (
    <div
      suppressHydrationWarning
      style={{
        height: '100vh',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        background: gradientBg,
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      }}
    >
      <style>{adminStyles}</style>

      <AdminHeader
        screenSize={screenSize}
        onLogoutClick={handleLogoutClick}
      />

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <AdminSidebar
          screenSize={screenSize}
          isCollapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        />

        <main
          style={{
            flex: 1,
            padding: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'auto',
            boxSizing: 'border-box',
          }}
        >
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: rv(screenSize, '0.75rem', '1rem', '1.25rem', '1.5rem') as string,
          }}>
            <h2 style={{
              fontSize: rv(screenSize, '1rem', '1.125rem', '1.25rem', '1.5rem') as string,
              fontWeight: 700,
              color: '#2d5a87',
              margin: 0,
            }}>
              Добре дошли, {user?.name || user?.username || 'Администратор'}!
            </h2>
            <button
              onClick={handleCreate}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: rv(screenSize, '0.2rem', '0.25rem', '0.375rem', '0.5rem') as string,
                padding: rv(screenSize, '0.375rem 0.5rem', '0.4rem 0.625rem', '0.5rem 0.75rem', '0.625rem 1rem') as string,
                backgroundColor: '#5B9FED',
                color: 'white',
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                border: 'none',
                cursor: 'pointer',
                fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string,
                fontWeight: 600,
                fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                boxShadow: '0 4px 12px rgba(91, 159, 237, 0.25)',
                transition: 'background-color 200ms',
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#4A8FDC'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#5B9FED'}
            >
              <Plus style={{
                width: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                height: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
              }} />
              Нова резервация
            </button>
          </div>

          <AdminDashboardStats
            screenSize={screenSize}
            bookings={bookings}
            activeBooking={activeBooking}
            upcomingBookings={upcomingBookings}
            utilizationRate={utilizationRate}
            averageDuration={averageDuration}
          />

          <AdminScheduleGraph
            screenSize={screenSize}
            bookings={bookings}
            displayDays={displayDays}
            selectedWeekStart={selectedWeekStart}
            isCustomPeriod={isCustomPeriod}
            dateFilter={dateFilter}
            showDatePicker={showDatePicker}
            graphRef={graphRef}
            highlightedIds={highlightedIds}
            onNavigatePeriod={navigatePeriod}
            onThisWeekClick={handleThisWeekClick}
            onDatePickerOpen={() => setShowDatePicker(true)}
            onDatePickerClose={() => setShowDatePicker(false)}
            onDateFilterChange={handleDateFilterChange}
            onDownloadClick={() => setShowDownloadDialog(true)}
            onBookingClick={setViewingBooking}
          />
        </main>
      </div>

      <AdminLogoutModal
        screenSize={screenSize}
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleLogoutConfirm}
      />

      <AdminBookingInfoModal
        screenSize={screenSize}
        booking={viewingBooking}
        isClosing={isModalClosing}
        onClose={closeBookingModal}
        onDelete={handleDelete}
      />

      <AdminDeleteModal
        screenSize={screenSize}
        isOpen={isDeleteModalOpen}
        count={1}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
      />

      <AdminDownloadDialog
        screenSize={screenSize}
        isOpen={showDownloadDialog}
        isExporting={isExporting}
        periodText={getPeriodText()}
        onClose={() => setShowDownloadDialog(false)}
        onExportExcel={exportToExcel}
        onExportPDF={exportToPDF}
      />

      <AdminBookingModal
        screenSize={screenSize}
        isOpen={isModalOpen}
        isEditMode={isEditMode}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        onClose={() => setIsModalOpen(false)}
      />

      <Toaster
        position="top-center"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#333',
            color: '#fff',
            borderRadius: '8px',
          },
          success: {
            style: {
              background: '#10b981',
            },
          },
          error: {
            style: {
              background: '#ef4444',
            },
          },
        }}
      />
    </div>
  );
}
