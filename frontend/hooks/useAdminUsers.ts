'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import toast from 'react-hot-toast';
import { User, UserFormData, ScreenSize } from '@/types/admin';
import { adminAPI } from '@/lib/api';
import { useAdminStore } from '@/store/adminStore';
import { useSSEMultiple } from '@/hooks/useSSE';

const initialFormData: UserFormData = {
  username: '',
  name: '',
  email: '',
  password: '',
};

export function useAdminUsers() {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, hasHydrated, user, logout } = useAdminStore();

  // State
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Modal states
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);

  // Highlight state for SSE updates
  const [highlightedIds, setHighlightedIds] = useState<Set<number>>(new Set());

  // Form state
  const [formData, setFormData] = useState<UserFormData>(initialFormData);

  // Screen size
  const [screenSize, setScreenSize] = useState<ScreenSize>('lg');

  // Screen size detection
  useEffect(() => {
    const updateScreenSize = () => {
      const width = window.innerWidth;
      if (width < 640) setScreenSize('sm');
      else if (width < 768) setScreenSize('md');
      else if (width < 1024) setScreenSize('lg');
      else setScreenSize('xl');
    };

    updateScreenSize();
    window.addEventListener('resize', updateScreenSize);
    return () => window.removeEventListener('resize', updateScreenSize);
  }, []);

  // Auth check - wait for hydration before redirecting
  useEffect(() => {
    if (!hasHydrated) return; // Wait for hydration

    if (!isAuthenticated) {
      router.push(`/admin?redirect=${encodeURIComponent(pathname)}`);
    } else {
      setIsLoading(false);
    }
  }, [hasHydrated, isAuthenticated, router, pathname]);

  // Fetch users
  const fetchUsers = useCallback(async () => {
    try {
      const response = await adminAPI.getAllUsers();
      setUsers(response.data.data);
    } catch (error: any) {
      console.error('Error fetching users:', error);
      if (error.response?.status !== 401) {
        toast.error('Грешка при зареждане на потребителите');
      }
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    if (isAuthenticated) {
      fetchUsers();
    }
  }, [isAuthenticated, fetchUsers]);

  // Subscribe to SSE events for real-time updates
  useSSEMultiple({
    'user.created': (data: { id: number; username: string; name: string | null; email: string | null }) => {
      if (data?.id) {
        // Add new user to the beginning of the list (only if it doesn't already exist)
        const newUser: User = {
          id: data.id,
          username: data.username,
          name: data.name,
          email: data.email,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        setUsers(prev => {
          // Check if user already exists to prevent duplicates
          if (prev.some(u => u.id === data.id)) {
            return prev;
          }
          return [newUser, ...prev];
        });

        // Highlight the new user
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
    'user.updated': (data: { id: number; username: string; name: string | null; email: string | null }) => {
      if (data?.id) {
        // Update the user in place
        setUsers(prev => prev.map(user =>
          user.id === data.id
            ? { ...user, username: data.username, name: data.name, email: data.email, updated_at: new Date().toISOString() }
            : user
        ));

        // Highlight the updated user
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
    'user.deleted': (data: { id: number }) => {
      if (data?.id) {
        // Remove the user from the list
        setUsers(prev => prev.filter(user => user.id !== data.id));
        // Also remove from selection if selected
        setSelectedIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(data.id);
          return newSet;
        });
      }
    },
  }, []);

  // Filter users based on search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredUsers(users);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = users.filter(
      (user) =>
        user.username.toLowerCase().includes(query) ||
        (user.name && user.name.toLowerCase().includes(query)) ||
        (user.email && user.email.toLowerCase().includes(query))
    );
    setFilteredUsers(filtered);
  }, [users, searchQuery]);

  // Selection handlers
  const toggleSelectAll = useCallback(() => {
    if (selectedIds.size === filteredUsers.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredUsers.map((u) => u.id)));
    }
  }, [filteredUsers, selectedIds.size]);

  const toggleSelect = useCallback((id: number) => {
    setSelectedIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  }, []);

  // Modal handlers
  const handleCreateClick = useCallback(() => {
    setFormData(initialFormData);
    setIsEditMode(false);
    setEditingUserId(null);
    setIsUserModalOpen(true);
  }, []);

  const handleEditClick = useCallback((targetUser: User) => {
    setFormData({
      username: targetUser.username,
      name: targetUser.name || '',
      email: targetUser.email || '',
      password: '',
    });
    setIsEditMode(true);
    setEditingUserId(targetUser.id);
    setIsUserModalOpen(true);
  }, []);

  const handleDeleteClick = useCallback((id: number) => {
    setDeleteTargetId(id);
    setIsDeleteModalOpen(true);
  }, []);

  const handleBulkDeleteClick = useCallback(() => {
    if (selectedIds.size === 0) return;

    // Check if current user is in selection
    if (user && selectedIds.has(user.id)) {
      toast.error('Не можете да изтриете собствения си акаунт');
      return;
    }

    setDeleteTargetId(null);
    setIsDeleteModalOpen(true);
  }, [selectedIds, user]);

  const handleLogoutClick = useCallback(() => {
    setIsLogoutModalOpen(true);
  }, []);

  // Submit handlers
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      try {
        if (isEditMode && editingUserId) {
          // Update user
          const updateData: Partial<UserFormData> = {
            username: formData.username,
            name: formData.name || undefined,
            email: formData.email || undefined,
          };

          // Only include password if it's not empty
          if (formData.password) {
            updateData.password = formData.password;
          }

          await adminAPI.updateUser(editingUserId, updateData);
          toast.success('Потребителят е обновен успешно');
        } else {
          // Create user
          await adminAPI.createUser(formData);
          toast.success('Потребителят е създаден успешно');
        }

        setIsUserModalOpen(false);
        setFormData(initialFormData);
        fetchUsers();
      } catch (error: any) {
        console.error('Error saving user:', error);
        const message =
          error.response?.data?.message ||
          error.response?.data?.errors?.username?.[0] ||
          error.response?.data?.errors?.email?.[0] ||
          'Грешка при запазване на потребителя';
        toast.error(message);
      }
    },
    [isEditMode, editingUserId, formData, fetchUsers]
  );

  const handleDeleteConfirm = useCallback(async () => {
    try {
      if (deleteTargetId) {
        // Single delete
        await adminAPI.deleteUser(deleteTargetId);
        toast.success('Потребителят е изтрит успешно');
      } else {
        // Bulk delete
        const idsToDelete = Array.from(selectedIds);
        await Promise.all(idsToDelete.map((id) => adminAPI.deleteUser(id)));
        toast.success(`${idsToDelete.length} потребител${idsToDelete.length === 1 ? 'ят е изтрит' : 'и са изтрити'} успешно`);
        setSelectedIds(new Set());
      }

      setIsDeleteModalOpen(false);
      setDeleteTargetId(null);
      fetchUsers();
    } catch (error: any) {
      console.error('Error deleting user:', error);
      const message = error.response?.data?.message || 'Грешка при изтриване на потребителя';
      toast.error(message);
    }
  }, [deleteTargetId, selectedIds, fetchUsers]);

  const handleLogoutConfirm = useCallback(async () => {
    try {
      await adminAPI.logout();
    } catch (error) {
      console.error('Error logging out:', error);
    } finally {
      logout();
      router.push('/admin');
    }
  }, [logout, router]);

  return {
    // Data
    users: filteredUsers,
    totalUsers: users.length,
    isLoading,
    searchQuery,
    setSearchQuery,
    selectedIds,
    currentUserId: user?.id,
    highlightedIds,

    // Modals
    isUserModalOpen,
    setIsUserModalOpen,
    isDeleteModalOpen,
    setIsDeleteModalOpen,
    isLogoutModalOpen,
    setIsLogoutModalOpen,
    isEditMode,
    deleteCount: deleteTargetId ? 1 : selectedIds.size,

    // Form
    formData,
    setFormData,

    // Screen
    screenSize,
    isAuthenticated,
    hasHydrated,

    // Handlers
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
    fetchUsers,
  };
}
