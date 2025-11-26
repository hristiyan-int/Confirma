'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import toast from 'react-hot-toast';
import { AuditLog, AuditActionType, AuditSortOption, ScreenSize, DateFilter } from '@/types/admin';
import { adminAPI } from '@/lib/api';
import { useAdminStore } from '@/store/adminStore';
import { useSSE } from '@/hooks/useSSE';

export function useAdminAuditLogs() {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, hasHydrated, logout } = useAdminStore();

  // State
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState<AuditActionType>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>({ startDate: '', endDate: '' });
  const [sortBy, setSortBy] = useState<AuditSortOption>('date_desc');

  // Modal states
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  // Highlight state for SSE updates
  const [highlightedIds, setHighlightedIds] = useState<Set<number>>(new Set());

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

  // Fetch audit logs
  const fetchAuditLogs = useCallback(async () => {
    try {
      const params: Record<string, string> = {};
      if (actionFilter !== 'all') {
        params.action = actionFilter;
      }
      if (dateFilter.startDate) {
        params.start_date = dateFilter.startDate;
      }
      if (dateFilter.endDate) {
        params.end_date = dateFilter.endDate;
      }

      const response = await adminAPI.getAuditLogs(params);
      setAuditLogs(response.data.data);
    } catch (error: any) {
      console.error('Error fetching audit logs:', error);
      if (error.response?.status !== 401) {
        toast.error('Грешка при зареждане на одит логовете');
      }
    }
  }, [actionFilter, dateFilter]);

  // Initial fetch
  useEffect(() => {
    if (isAuthenticated) {
      fetchAuditLogs();
    }
  }, [isAuthenticated, fetchAuditLogs]);

  // Subscribe to SSE events for real-time updates
  useSSE('audit.created', (data: {
    id: number;
    action: string;
    entity_type: string;
    entity_id: number | null;
    user_id: number | null;
    user_name: string | null;
    details: string | null;
    ip_address: string | null;
    created_at: string;
  }) => {
    if (data?.id) {
      // Add new audit log to the beginning of the list (only if it doesn't already exist)
      const newLog: AuditLog = {
        id: data.id,
        action: data.action,
        entity_type: data.entity_type,
        entity_id: data.entity_id,
        user_id: data.user_id,
        user_name: data.user_name,
        details: data.details,
        ip_address: data.ip_address,
        created_at: data.created_at,
      };
      setAuditLogs(prev => {
        // Check if audit log already exists to prevent duplicates
        if (prev.some(log => log.id === data.id)) {
          return prev;
        }
        return [newLog, ...prev];
      });

      // Highlight the new log
      setHighlightedIds(prev => new Set(prev).add(data.id));
      setTimeout(() => {
        setHighlightedIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(data.id);
          return newSet;
        });
      }, 3000);
    }
  }, []);

  // Filter and sort logs
  useEffect(() => {
    let result = [...auditLogs];

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (log) =>
          log.action.toLowerCase().includes(query) ||
          log.entity_type.toLowerCase().includes(query) ||
          (log.user_name && log.user_name.toLowerCase().includes(query)) ||
          (log.details && log.details.toLowerCase().includes(query)) ||
          (log.ip_address && log.ip_address.toLowerCase().includes(query))
      );
    }

    // Apply sorting
    result.sort((a, b) => {
      switch (sortBy) {
        case 'date_desc':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'date_asc':
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case 'action_asc':
          return a.action.localeCompare(b.action, 'bg');
        case 'action_desc':
          return b.action.localeCompare(a.action, 'bg');
        case 'user_asc':
          return (a.user_name || '').localeCompare(b.user_name || '', 'bg');
        case 'user_desc':
          return (b.user_name || '').localeCompare(a.user_name || '', 'bg');
        case 'entity_asc':
          return a.entity_type.localeCompare(b.entity_type, 'bg');
        case 'entity_desc':
          return b.entity_type.localeCompare(a.entity_type, 'bg');
        default:
          return 0;
      }
    });

    setFilteredLogs(result);
  }, [auditLogs, searchQuery, sortBy]);

  // Handlers
  const handleLogoutClick = useCallback(() => {
    setIsLogoutModalOpen(true);
  }, []);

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

  const clearFilters = useCallback(() => {
    setSearchQuery('');
    setActionFilter('all');
    setDateFilter({ startDate: '', endDate: '' });
    setSortBy('date_desc');
  }, []);

  // Calculate action counts
  const actionCounts = useMemo(() => {
    return auditLogs.reduce(
      (acc, log) => {
        const action = log.action as 'create' | 'update' | 'delete' | 'login' | 'logout';
        if (acc[action] !== undefined) {
          acc[action]++;
        }
        return acc;
      },
      { create: 0, update: 0, delete: 0, login: 0, logout: 0 }
    );
  }, [auditLogs]);

  return {
    // Data
    auditLogs: filteredLogs,
    totalLogs: auditLogs.length,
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

    // Modals
    isLogoutModalOpen,
    setIsLogoutModalOpen,

    // Screen
    screenSize,
    isAuthenticated,
    hasHydrated,

    // Handlers
    handleLogoutClick,
    handleLogoutConfirm,
    clearFilters,
    fetchAuditLogs,
  };
}
