'use client';

import { useState } from 'react';
import { useAdminDashboard } from '@/hooks/useAdminDashboard';
import { useAdminStore } from '@/store/adminStore';
import Loading from '@/components/Loading';
import { adminStyles, rv, gradientBg } from '@/lib/admin-styles';
import AdminHeader from '@/components/admin/AdminHeader';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminStatsCards from '@/components/admin/AdminStatsCards';
import AdminFilterBar from '@/components/admin/AdminFilterBar';
import AdminBookingsTable from '@/components/admin/AdminBookingsTable';
import AdminBookingModal from '@/components/admin/AdminBookingModal';
import AdminLogoutModal from '@/components/admin/AdminLogoutModal';
import AdminDeleteModal from '@/components/admin/AdminDeleteModal';
import AdminDownloadDialog from '@/components/admin/AdminDownloadDialog';
import { format, parseISO } from 'date-fns';
import { bg } from 'date-fns/locale';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Booking } from '@/types/admin';
import { addCyrillicFont } from '@/lib/pdf-fonts';

export default function AdminBookings() {
  const { sidebarCollapsed, setSidebarCollapsed } = useAdminStore();
  const [showDownloadDialog, setShowDownloadDialog] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const {
    bookings,
    isLoading,
    isModalOpen,
    setIsModalOpen,
    isEditMode,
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
    isAuthenticated,
    filteredBookings,
    todayCount,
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
    hasHydrated,
  } = useAdminDashboard();

  // Helper functions for formatting
  const formatDateTime = (dateTimeString: string) => {
    try {
      return format(parseISO(dateTimeString), 'dd MMM yyyy', { locale: bg });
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

  const formatDateTimeWithTime = (dateTimeString: string) => {
    try {
      return format(parseISO(dateTimeString), 'dd MMM yyyy, HH:mm', { locale: bg });
    } catch {
      return dateTimeString;
    }
  };

  // Get period text for export
  const getPeriodText = () => {
    if (dateFilter.startDate && dateFilter.endDate) {
      return `Период: ${format(parseISO(dateFilter.startDate), 'dd MMM yyyy', { locale: bg })} - ${format(parseISO(dateFilter.endDate), 'dd MMM yyyy', { locale: bg })}`;
    }
    if (dateFilter.startDate) {
      return `От: ${format(parseISO(dateFilter.startDate), 'dd MMM yyyy', { locale: bg })}`;
    }
    if (showAllBookings) {
      return 'Всички резервации';
    }
    return `Резервации за днес (${format(new Date(), 'dd MMM yyyy', { locale: bg })})`;
  };

  // Export to Excel
  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      // Prepare data for Excel
      const excelData = filteredBookings.map((booking, index) => ({
        '№': index + 1,
        'Клиент': booking.user_name,
        'Дата': formatDateTime(booking.start_time),
        'Час': formatTimeRange(booking),
        'Създадена на': formatDateTimeWithTime(booking.created_at),
        'ID': booking.id,
      }));

      // Create workbook
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(excelData);

      // Set column widths
      ws['!cols'] = [
        { wch: 5 },   // №
        { wch: 25 },  // Клиент
        { wch: 15 },  // Дата
        { wch: 15 },  // Час
        { wch: 20 },  // Създадена на
        { wch: 10 },  // ID
      ];

      XLSX.utils.book_append_sheet(wb, ws, 'Резервации');

      // Generate filename
      const dateStr = format(new Date(), 'yyyy-MM-dd');
      const filename = `rezervacii_${dateStr}.xlsx`;

      // Download
      XLSX.writeFile(wb, filename);
    } catch (error) {
      console.error('Error exporting to Excel:', error);
    } finally {
      setIsExporting(false);
      setShowDownloadDialog(false);
    }
  };

  // Export to PDF
  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      // Create PDF with A4 landscape for better table display
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
      });

      // Add Cyrillic font support
      await addCyrillicFont(pdf);

      // Add title
      pdf.setFontSize(18);
      pdf.setTextColor(45, 90, 135); // #2d5a87
      pdf.text('Списък с резервации', 14, 20);

      // Add period info
      pdf.setFontSize(11);
      pdf.setTextColor(90, 127, 160); // #5a7fa0
      pdf.text(getPeriodText(), 14, 28);
      pdf.text(`Общо: ${filteredBookings.length} резервации`, 14, 34);

      // Prepare table data
      const tableData = filteredBookings.map((booking, index) => [
        (index + 1).toString(),
        booking.user_name,
        formatDateTime(booking.start_time),
        formatTimeRange(booking),
        formatDateTimeWithTime(booking.created_at),
        booking.id.toString(),
      ]);

      // Add table using autoTable
      autoTable(pdf, {
        startY: 42,
        head: [['№', 'Клиент', 'Дата', 'Час', 'Създадена на', 'ID']],
        body: tableData,
        headStyles: {
          fillColor: [45, 90, 135], // #2d5a87
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          halign: 'center',
          font: 'DejaVuSans',
        },
        bodyStyles: {
          textColor: [74, 112, 153], // #4a7099
          font: 'DejaVuSans',
        },
        alternateRowStyles: {
          fillColor: [245, 247, 250], // light blue-gray
        },
        columnStyles: {
          0: { halign: 'center', cellWidth: 15 },
          1: { halign: 'left', cellWidth: 52 },
          2: { halign: 'center', cellWidth: 35 },
          3: { halign: 'center', cellWidth: 35 },
          4: { halign: 'center', cellWidth: 45 },
          5: { halign: 'center', cellWidth: 20 },
        },
        styles: {
          fontSize: 10,
          cellPadding: 4,
          font: 'DejaVuSans',
        },
        margin: { left: 14, right: 14 },
      });

      // Add footer
      const pageCount = pdf.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        pdf.setPage(i);
        pdf.setFontSize(9);
        pdf.setTextColor(148, 163, 184); // #94a3b8
        pdf.text(
          `Генерирано на ${format(new Date(), 'dd MMM yyyy, HH:mm', { locale: bg })} | Страница ${i} от ${pageCount}`,
          pdf.internal.pageSize.getWidth() / 2,
          pdf.internal.pageSize.getHeight() - 10,
          { align: 'center' }
        );
      }

      // Generate filename
      const dateStr = format(new Date(), 'yyyy-MM-dd');
      const filename = `rezervacii_${dateStr}.pdf`;

      // Download
      pdf.save(filename);
    } catch (error) {
      console.error('Error exporting to PDF:', error);
    } finally {
      setIsExporting(false);
      setShowDownloadDialog(false);
    }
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
            padding: rv(screenSize, '0.5rem', '0.75rem', '1rem', '1.5rem') as string,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxSizing: 'border-box',
          }}
        >
        <AdminStatsCards
          screenSize={screenSize}
          totalCount={bookings.length}
          todayCount={todayCount}
        />

        <AdminFilterBar
          screenSize={screenSize}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          dateFilter={dateFilter}
          setDateFilter={setDateFilter}
          sortBy={sortBy}
          setSortBy={setSortBy}
          showAllBookings={showAllBookings}
          setShowAllBookings={setShowAllBookings}
          selectedCount={selectedIds.size}
          onBulkDelete={handleBulkDelete}
          onClearFilters={clearFilters}
          onDownload={() => setShowDownloadDialog(true)}
        />

        <div
          style={{
            flex: 1,
            backgroundColor: 'rgba(255, 255, 255, 0.6)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
            border: '1px solid rgba(255, 255, 255, 0.4)',
            overflow: 'hidden',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}
        >
          <AdminBookingsTable
            screenSize={screenSize}
            bookings={filteredBookings}
            selectedIds={selectedIds}
            highlightedIds={highlightedIds}
            onToggleSelectAll={toggleSelectAll}
            onToggleSelect={toggleSelect}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onCreate={handleCreate}
            totalBookings={bookings.length}
          />
        </div>
      </main>
      </div>

      <AdminBookingModal
        screenSize={screenSize}
        isOpen={isModalOpen}
        isEditMode={isEditMode}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        onClose={() => setIsModalOpen(false)}
      />

      <AdminLogoutModal
        screenSize={screenSize}
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleLogoutConfirm}
      />

      <AdminDeleteModal
        screenSize={screenSize}
        isOpen={isDeleteModalOpen}
        count={deleteTarget.type === 'bulk' ? selectedIds.size : 1}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
      />

      <AdminDownloadDialog
        screenSize={screenSize}
        isOpen={showDownloadDialog}
        isExporting={isExporting}
        periodText={getPeriodText()}
        onClose={() => setShowDownloadDialog(false)}
        onExportExcel={handleExportExcel}
        onExportPDF={handleExportPDF}
      />
    </div>
  );
}
