'use client';

import { useState, useRef, Fragment } from 'react';
import { FileText, Search, X, Calendar, ChevronDown, Filter, ArrowUpDown, Plus, Edit, Trash2, LogIn, LogOut } from 'lucide-react';
import Loading from '@/components/Loading';
import { format, parseISO } from 'date-fns';
import { bg } from 'date-fns/locale';
import { Listbox, Transition } from '@headlessui/react';
import { createPortal } from 'react-dom';
import { useAdminAuditLogs } from '@/hooks/useAdminAuditLogs';
import { useAdminStore } from '@/store/adminStore';
import { adminStyles, rv, gradientBg } from '@/lib/admin-styles';
import AdminHeader from '@/components/admin/AdminHeader';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminAuditLogsTable from '@/components/admin/AdminAuditLogsTable';
import AdminLogoutModal from '@/components/admin/AdminLogoutModal';
import AdminDateRangePicker from '@/components/admin/AdminDateRangePicker';
import AdminAuditLogInfoModal from '@/components/admin/AdminAuditLogInfoModal';
import { AuditActionType, AuditSortOption, auditSortOptions, AuditLog } from '@/types/admin';

const actionOptions: { value: AuditActionType; label: string }[] = [
  { value: 'all', label: 'Всички действия' },
  { value: 'create', label: 'Създаване' },
  { value: 'update', label: 'Обновяване' },
  { value: 'delete', label: 'Изтриване' },
  { value: 'login', label: 'Вход' },
  { value: 'logout', label: 'Изход' },
];

export default function AdminAuditLogs() {
  const { sidebarCollapsed, setSidebarCollapsed } = useAdminStore();
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [dateButtonRect, setDateButtonRect] = useState<DOMRect | null>(null);
  const [actionButtonRect, setActionButtonRect] = useState<DOMRect | null>(null);
  const [sortButtonRect, setSortButtonRect] = useState<DOMRect | null>(null);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [isModalClosing, setIsModalClosing] = useState(false);
  const dateButtonRef = useRef<HTMLButtonElement>(null);
  const actionButtonRef = useRef<HTMLButtonElement>(null);
  const sortButtonRef = useRef<HTMLButtonElement>(null);

  const closeLogModal = () => {
    setIsModalClosing(true);
    setTimeout(() => {
      setSelectedLog(null);
      setIsModalClosing(false);
    }, 200);
  };

  const {
    auditLogs,
    totalLogs,
    actionCounts,
    isLoading,
    searchQuery,
    setSearchQuery,
    actionFilter,
    setActionFilter,
    dateFilter,
    setDateFilter,
    sortBy,
    setSortBy,
    highlightedIds,
    isLogoutModalOpen,
    setIsLogoutModalOpen,
    screenSize,
    isAuthenticated,
    handleLogoutClick,
    handleLogoutConfirm,
    clearFilters,
    fetchAuditLogs,
    hasHydrated,
  } = useAdminAuditLogs();

  // Wait for hydration before showing content
  if (!hasHydrated || !isAuthenticated) {
    return null;
  }

  if (isLoading) {
    return <Loading />;
  }

  const hasFilters = searchQuery || actionFilter !== 'all' || dateFilter.startDate || dateFilter.endDate || sortBy !== 'date_desc';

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
          {/* Stats Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: rv(screenSize, 'repeat(3, 1fr)', 'repeat(3, 1fr)', 'repeat(6, 1fr)', 'repeat(6, 1fr)') as string,
              gap: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
              marginBottom: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
            }}
          >
            {/* Total Records */}
            <div
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.6)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
                border: '1px solid rgba(255, 255, 255, 0.4)',
                padding: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <FileText style={{
                  width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  color: '#5B9FED',
                }} />
                <span style={{ fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#5a7fa0', fontWeight: 500 }}>
                  Общо
                </span>
              </div>
              <p style={{ fontSize: rv(screenSize, '1.25rem', '1.5rem', '1.75rem', '2rem') as string, fontWeight: 700, color: '#2d5a87', margin: 0 }}>
                {totalLogs}
              </p>
            </div>

            {/* Create */}
            <div
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.6)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
                border: '1px solid rgba(255, 255, 255, 0.4)',
                padding: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <Plus style={{
                  width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  color: '#16a34a',
                }} />
                <span style={{ fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#5a7fa0', fontWeight: 500 }}>
                  Създаване
                </span>
              </div>
              <p style={{ fontSize: rv(screenSize, '1.25rem', '1.5rem', '1.75rem', '2rem') as string, fontWeight: 700, color: '#16a34a', margin: 0 }}>
                {actionCounts.create}
              </p>
            </div>

            {/* Update */}
            <div
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.6)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
                border: '1px solid rgba(255, 255, 255, 0.4)',
                padding: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <Edit style={{
                  width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  color: '#2563eb',
                }} />
                <span style={{ fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#5a7fa0', fontWeight: 500 }}>
                  Обновяване
                </span>
              </div>
              <p style={{ fontSize: rv(screenSize, '1.25rem', '1.5rem', '1.75rem', '2rem') as string, fontWeight: 700, color: '#2563eb', margin: 0 }}>
                {actionCounts.update}
              </p>
            </div>

            {/* Delete */}
            <div
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.6)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
                border: '1px solid rgba(255, 255, 255, 0.4)',
                padding: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <Trash2 style={{
                  width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  color: '#dc2626',
                }} />
                <span style={{ fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#5a7fa0', fontWeight: 500 }}>
                  Изтриване
                </span>
              </div>
              <p style={{ fontSize: rv(screenSize, '1.25rem', '1.5rem', '1.75rem', '2rem') as string, fontWeight: 700, color: '#dc2626', margin: 0 }}>
                {actionCounts.delete}
              </p>
            </div>

            {/* Login */}
            <div
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.6)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
                border: '1px solid rgba(255, 255, 255, 0.4)',
                padding: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <LogIn style={{
                  width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  color: '#9333ea',
                }} />
                <span style={{ fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#5a7fa0', fontWeight: 500 }}>
                  Вход
                </span>
              </div>
              <p style={{ fontSize: rv(screenSize, '1.25rem', '1.5rem', '1.75rem', '2rem') as string, fontWeight: 700, color: '#9333ea', margin: 0 }}>
                {actionCounts.login}
              </p>
            </div>

            {/* Logout */}
            <div
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.6)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
                border: '1px solid rgba(255, 255, 255, 0.4)',
                padding: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <LogOut style={{
                  width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  color: '#6b7280',
                }} />
                <span style={{ fontSize: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string, color: '#5a7fa0', fontWeight: 500 }}>
                  Изход
                </span>
              </div>
              <p style={{ fontSize: rv(screenSize, '1.25rem', '1.5rem', '1.75rem', '2rem') as string, fontWeight: 700, color: '#6b7280', margin: 0 }}>
                {actionCounts.logout}
              </p>
            </div>
          </div>

          {/* Filter Bar */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
              marginBottom: rv(screenSize, '0.5rem', '0.75rem', '1rem', '1.25rem') as string,
              alignItems: 'center',
            }}
          >
            {/* Search */}
            <div style={{ position: 'relative', flex: 1, minWidth: rv(screenSize, '120px', '150px', '200px', '250px') as string }}>
              <Search
                style={{
                  position: 'absolute',
                  left: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '0.875rem') as string,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  color: '#94a3b8',
                }}
              />
              <input
                type="text"
                placeholder="Търсене..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: rv(screenSize, '0.375rem 0.5rem 0.375rem 1.75rem', '0.5rem 0.625rem 0.5rem 2rem', '0.625rem 0.75rem 0.625rem 2.25rem', '0.75rem 1rem 0.75rem 2.5rem') as string,
                  backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  border: '1px solid rgba(255, 255, 255, 0.8)',
                  borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                  fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                  color: '#2d5a87',
                  boxSizing: 'border-box',
                  transition: 'all 200ms ease',
                }}
              />
            </div>

            {/* Action Filter */}
            <div style={{ position: 'relative', minWidth: rv(screenSize, '100px', '120px', '140px', '160px') as string }}>
              <Listbox value={actionFilter} onChange={(value: AuditActionType) => setActionFilter(value)}>
                {({ open }) => {
                  if (open && actionButtonRef.current && typeof window !== 'undefined') {
                    requestAnimationFrame(() => {
                      if (actionButtonRef.current) {
                        setActionButtonRect(actionButtonRef.current.getBoundingClientRect());
                      }
                    });
                  }
                  return (
                    <>
                      <Listbox.Button
                        ref={actionButtonRef}
                        style={{
                          width: '100%',
                          padding: rv(screenSize, '0.375rem 1.5rem 0.375rem 0.5rem', '0.5rem 1.75rem 0.5rem 0.625rem', '0.625rem 2rem 0.625rem 0.75rem', '0.75rem 2.25rem 0.75rem 1rem') as string,
                          backgroundColor: 'white',
                          border: '1px solid #e2e8f0',
                          borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                          fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                          color: '#2d5a87',
                          cursor: 'pointer',
                          textAlign: 'left',
                          boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string, overflow: 'hidden' }}>
                          <Filter style={{
                            width: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                            height: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                            color: '#64748b',
                            flexShrink: 0,
                          }} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {actionOptions.find(opt => opt.value === actionFilter)?.label}
                          </span>
                        </span>
                        <span style={{ position: 'absolute', right: '0.5rem', top: '50%', transform: 'translateY(-50%)' }}>
                          <ChevronDown style={{ width: '0.75rem', height: '0.75rem', color: '#64748b', transition: 'transform 200ms', transform: open ? 'rotate(180deg)' : '' }} />
                        </span>
                      </Listbox.Button>

                      {open && actionButtonRect && typeof window !== 'undefined' && createPortal(
                        <Transition as={Fragment} show={open} leave="transition ease-in duration-100" leaveFrom="opacity-100" leaveTo="opacity-0">
                          <Listbox.Options
                            className="animate-scale-in"
                            style={{
                              position: 'fixed',
                              zIndex: 9999,
                              top: `${actionButtonRect.bottom + 4}px`,
                              left: `${actionButtonRect.left}px`,
                              width: `${actionButtonRect.width}px`,
                              backgroundColor: 'white',
                              border: '1px solid #e2e8f0',
                              borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                              boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                              padding: rv(screenSize, '0.125rem 0', '0.25rem 0', '0.375rem 0', '0.5rem 0') as string,
                              outline: 'none',
                              maxHeight: rv(screenSize, '150px', '180px', '200px', '250px') as string,
                              overflowY: 'auto',
                            }}
                          >
                            {actionOptions.map((option) => (
                              <Listbox.Option key={option.value} value={option.value} style={{ cursor: 'pointer' }}>
                                {({ active, selected }) => (
                                  <div
                                    style={{
                                      padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                                      fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                                      fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                                      backgroundColor: active ? '#eff6ff' : 'white',
                                      color: selected ? '#1e40af' : active ? '#1e40af' : '#2d5a87',
                                      fontWeight: selected ? 600 : 400,
                                    }}
                                  >
                                    {option.label}
                                  </div>
                                )}
                              </Listbox.Option>
                            ))}
                          </Listbox.Options>
                        </Transition>,
                        document.body
                      )}
                    </>
                  );
                }}
              </Listbox>
            </div>

            {/* Date Range Picker */}
            <button
              ref={dateButtonRef}
              onClick={() => {
                if (dateButtonRef.current) {
                  setDateButtonRect(dateButtonRef.current.getBoundingClientRect());
                  setIsDatePickerOpen(true);
                }
              }}
              style={{
                display: screenSize === 'sm' ? 'none' : 'flex',
                alignItems: 'center',
                gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                backgroundColor: 'white',
                border: '1px solid #e2e8f0',
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                color: (dateFilter.startDate || dateFilter.endDate) ? '#2d5a87' : '#94a3b8',
                cursor: 'pointer',
                boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
              }}
            >
              <Calendar style={{
                width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                color: '#64748b',
              }} />
              {dateFilter.startDate && dateFilter.endDate ? (
                <span>
                  {format(parseISO(dateFilter.startDate), 'dd MMM', { locale: bg })} - {format(parseISO(dateFilter.endDate), 'dd MMM', { locale: bg })}
                </span>
              ) : dateFilter.startDate ? (
                <span>От {format(parseISO(dateFilter.startDate), 'dd MMM', { locale: bg })}</span>
              ) : (
                <span>Период</span>
              )}
            </button>

            {/* Sort Dropdown */}
            <div style={{ position: 'relative', minWidth: rv(screenSize, '100px', '120px', '140px', '160px') as string }}>
              <Listbox value={sortBy} onChange={(value: AuditSortOption) => setSortBy(value)}>
                {({ open }) => {
                  if (open && sortButtonRef.current && typeof window !== 'undefined') {
                    requestAnimationFrame(() => {
                      if (sortButtonRef.current) {
                        setSortButtonRect(sortButtonRef.current.getBoundingClientRect());
                      }
                    });
                  }
                  return (
                    <>
                      <Listbox.Button
                        ref={sortButtonRef}
                        style={{
                          width: '100%',
                          padding: rv(screenSize, '0.375rem 1.5rem 0.375rem 0.5rem', '0.5rem 1.75rem 0.5rem 0.625rem', '0.625rem 2rem 0.625rem 0.75rem', '0.75rem 2.25rem 0.75rem 1rem') as string,
                          backgroundColor: 'white',
                          border: '1px solid #e2e8f0',
                          borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                          fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                          color: '#2d5a87',
                          cursor: 'pointer',
                          textAlign: 'left',
                          boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string, overflow: 'hidden' }}>
                          <ArrowUpDown style={{
                            width: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                            height: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                            color: '#64748b',
                            flexShrink: 0,
                          }} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {auditSortOptions.find(opt => opt.value === sortBy)?.label}
                          </span>
                        </span>
                        <span style={{ position: 'absolute', right: '0.5rem', top: '50%', transform: 'translateY(-50%)' }}>
                          <ChevronDown style={{ width: '0.75rem', height: '0.75rem', color: '#64748b', transition: 'transform 200ms', transform: open ? 'rotate(180deg)' : '' }} />
                        </span>
                      </Listbox.Button>

                      {open && sortButtonRect && typeof window !== 'undefined' && createPortal(
                        <Transition as={Fragment} show={open} leave="transition ease-in duration-100" leaveFrom="opacity-100" leaveTo="opacity-0">
                          <Listbox.Options
                            className="animate-scale-in"
                            style={{
                              position: 'fixed',
                              zIndex: 9999,
                              top: `${sortButtonRect.bottom + 4}px`,
                              left: `${sortButtonRect.left}px`,
                              width: `${sortButtonRect.width}px`,
                              backgroundColor: 'white',
                              border: '1px solid #e2e8f0',
                              borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                              boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                              padding: rv(screenSize, '0.125rem 0', '0.25rem 0', '0.375rem 0', '0.5rem 0') as string,
                              outline: 'none',
                              maxHeight: rv(screenSize, '150px', '180px', '200px', '250px') as string,
                              overflowY: 'auto',
                            }}
                          >
                            {auditSortOptions.map((option) => (
                              <Listbox.Option key={option.value} value={option.value} style={{ cursor: 'pointer' }}>
                                {({ active, selected }) => (
                                  <div
                                    style={{
                                      padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                                      fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                                      fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                                      backgroundColor: active ? '#eff6ff' : 'white',
                                      color: selected ? '#1e40af' : active ? '#1e40af' : '#2d5a87',
                                      fontWeight: selected ? 600 : 400,
                                    }}
                                  >
                                    {option.label}
                                  </div>
                                )}
                              </Listbox.Option>
                            ))}
                          </Listbox.Options>
                        </Transition>,
                        document.body
                      )}
                    </>
                  );
                }}
              </Listbox>
            </div>

            {/* Clear Filters Button */}
            {hasFilters && (
              <button
                onClick={clearFilters}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                  padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                  backgroundColor: '#f87171',
                  color: 'white',
                  border: 'none',
                  borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                  fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'background-color 200ms',
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#ef4444'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#f87171'}
              >
                <X style={{
                  width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                }} />
                Изчисти
              </button>
            )}

          </div>

          {/* Audit Logs Table */}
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
            <AdminAuditLogsTable
              screenSize={screenSize}
              auditLogs={auditLogs}
              highlightedIds={highlightedIds}
              onLogClick={setSelectedLog}
            />
          </div>
        </main>
      </div>

      <AdminLogoutModal
        screenSize={screenSize}
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleLogoutConfirm}
      />

      <AdminAuditLogInfoModal
        screenSize={screenSize}
        auditLog={selectedLog}
        isClosing={isModalClosing}
        onClose={closeLogModal}
      />

      {isDatePickerOpen && dateButtonRect && (
        <AdminDateRangePicker
          screenSize={screenSize}
          dateFilter={dateFilter}
          setDateFilter={setDateFilter}
          buttonRect={dateButtonRect}
          onClose={() => setIsDatePickerOpen(false)}
        />
      )}
    </div>
  );
}
