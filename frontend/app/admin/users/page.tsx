'use client';

import { Users, Search, Plus, Trash2 } from 'lucide-react';
import { useAdminUsers } from '@/hooks/useAdminUsers';
import { useAdminStore } from '@/store/adminStore';
import Loading from '@/components/Loading';
import { adminStyles, rv, gradientBg } from '@/lib/admin-styles';
import AdminHeader from '@/components/admin/AdminHeader';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminUsersTable from '@/components/admin/AdminUsersTable';
import AdminUserModal from '@/components/admin/AdminUserModal';
import AdminLogoutModal from '@/components/admin/AdminLogoutModal';
import AdminDeleteModal from '@/components/admin/AdminDeleteModal';

export default function AdminUsers() {
  const { sidebarCollapsed, setSidebarCollapsed } = useAdminStore();

  const {
    users,
    totalUsers,
    isLoading,
    searchQuery,
    setSearchQuery,
    selectedIds,
    currentUserId,
    highlightedIds,
    isUserModalOpen,
    setIsUserModalOpen,
    isDeleteModalOpen,
    setIsDeleteModalOpen,
    isLogoutModalOpen,
    setIsLogoutModalOpen,
    isEditMode,
    deleteCount,
    formData,
    setFormData,
    screenSize,
    isAuthenticated,
    toggleSelectAll,
    toggleSelect,
    handleCreateClick,
    handleEditClick,
    handleDeleteClick,
    handleBulkDeleteClick,
    handleLogoutClick,
    handleSubmit,
    handleDeleteConfirm,
    handleLogoutConfirm,
    hasHydrated,
  } = useAdminUsers();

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
          {/* Stats Card */}
          <div
            style={{
              display: 'flex',
              gap: rv(screenSize, '0.5rem', '0.75rem', '1rem', '1.25rem') as string,
              marginBottom: rv(screenSize, '0.5rem', '0.75rem', '1rem', '1.25rem') as string,
            }}
          >
            <div
              style={{
                flex: 1,
                backgroundColor: 'rgba(255, 255, 255, 0.6)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
                border: '1px solid rgba(255, 255, 255, 0.4)',
                padding: rv(screenSize, '0.625rem 0.75rem', '0.75rem 1rem', '1rem 1.25rem', '1.25rem 1.5rem') as string,
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string }}>
                <Users style={{
                  width: rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem') as string,
                  height: rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem') as string,
                  color: '#5B9FED',
                }} />
                <div>
                  <p style={{
                    fontSize: rv(screenSize, '0.5rem', '0.5625rem', '0.625rem', '0.75rem') as string,
                    color: '#5a7fa0',
                    margin: 0,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    fontWeight: 500,
                  }}>
                    Общо потребители
                  </p>
                  <p style={{
                    fontSize: rv(screenSize, '1rem', '1.25rem', '1.5rem', '1.75rem') as string,
                    fontWeight: 700,
                    color: '#2d5a87',
                    margin: 0,
                  }}>
                    {totalUsers}
                  </p>
                </div>
              </div>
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
                  backgroundColor: 'rgba(255, 255, 255, 0.6)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.4)',
                  borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                  fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                  color: '#0f172a',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Bulk Delete Button */}
            {selectedIds.size > 0 && (
              <button
                onClick={handleBulkDeleteClick}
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
                <Trash2 style={{
                  width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                  height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                }} />
                Изтрий ({selectedIds.size})
              </button>
            )}

            {/* Create Button */}
            <button
              onClick={handleCreateClick}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                backgroundColor: '#5B9FED',
                color: 'white',
                border: 'none',
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                fontWeight: 500,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(91, 159, 237, 0.25)',
                transition: 'background-color 200ms',
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#4A8FDC'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#5B9FED'}
            >
              <Plus style={{
                width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
                height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
              }} />
              Нов потребител
            </button>
          </div>

          {/* Users Table */}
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
            <AdminUsersTable
              screenSize={screenSize}
              users={users}
              selectedIds={selectedIds}
              highlightedIds={highlightedIds}
              onToggleSelectAll={toggleSelectAll}
              onToggleSelect={toggleSelect}
              onEdit={handleEditClick}
              onDelete={handleDeleteClick}
              onCreate={handleCreateClick}
              currentUserId={currentUserId}
            />
          </div>
        </main>
      </div>

      <AdminUserModal
        screenSize={screenSize}
        isOpen={isUserModalOpen}
        isEditMode={isEditMode}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        onClose={() => setIsUserModalOpen(false)}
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
        count={deleteCount}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        entityType="user"
      />
    </div>
  );
}
