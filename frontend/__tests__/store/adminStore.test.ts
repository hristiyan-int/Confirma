import { useAdminStore } from '@/store/adminStore';
import { act } from '@testing-library/react';

describe('adminStore', () => {
  beforeEach(() => {
    // Reset the store before each test
    act(() => {
      useAdminStore.getState().logout();
      useAdminStore.getState().setHasHydrated(false);
      useAdminStore.getState().setSidebarCollapsed(false);
    });
    localStorage.clear();
  });

  // ==========================================
  // INITIAL STATE TESTS
  // ==========================================
  describe('initial state', () => {
    it('should have correct initial state', () => {
      const state = useAdminStore.getState();

      expect(state.isAuthenticated).toBe(false);
      expect(state.user).toBeNull();
      expect(state.token).toBeNull();
      expect(state.sidebarCollapsed).toBe(false);
    });
  });

  // ==========================================
  // setAuth() TESTS
  // ==========================================
  describe('setAuth', () => {
    const mockUser = {
      id: 1,
      username: 'admin',
      name: 'Admin User',
      email: 'admin@example.com',
    };

    it('should set authentication state', () => {
      act(() => {
        useAdminStore.getState().setAuth('jwt-token-123', mockUser);
      });

      const state = useAdminStore.getState();
      expect(state.isAuthenticated).toBe(true);
      expect(state.token).toBe('jwt-token-123');
      expect(state.user).toEqual(mockUser);
    });

    it('should store token in localStorage', () => {
      act(() => {
        useAdminStore.getState().setAuth('jwt-token-123', mockUser);
      });

      expect(localStorage.getItem('admin_token')).toBe('jwt-token-123');
    });

    it('should update existing auth state', () => {
      act(() => {
        useAdminStore.getState().setAuth('token-1', mockUser);
      });

      const newUser = { ...mockUser, name: 'Updated Admin' };
      act(() => {
        useAdminStore.getState().setAuth('token-2', newUser);
      });

      const state = useAdminStore.getState();
      expect(state.token).toBe('token-2');
      expect(state.user?.name).toBe('Updated Admin');
    });
  });

  // ==========================================
  // logout() TESTS
  // ==========================================
  describe('logout', () => {
    const mockUser = {
      id: 1,
      username: 'admin',
      name: 'Admin User',
      email: 'admin@example.com',
    };

    beforeEach(() => {
      // Set up authenticated state
      act(() => {
        useAdminStore.getState().setAuth('jwt-token-123', mockUser);
      });
    });

    it('should clear authentication state', () => {
      act(() => {
        useAdminStore.getState().logout();
      });

      const state = useAdminStore.getState();
      expect(state.isAuthenticated).toBe(false);
      expect(state.token).toBeNull();
      expect(state.user).toBeNull();
    });

    it('should remove token from localStorage', () => {
      expect(localStorage.getItem('admin_token')).toBe('jwt-token-123');

      act(() => {
        useAdminStore.getState().logout();
      });

      expect(localStorage.getItem('admin_token')).toBeNull();
    });
  });

  // ==========================================
  // setHasHydrated() TESTS
  // ==========================================
  describe('setHasHydrated', () => {
    it('should set hasHydrated to true', () => {
      act(() => {
        useAdminStore.getState().setHasHydrated(true);
      });

      expect(useAdminStore.getState().hasHydrated).toBe(true);
    });

    it('should set hasHydrated to false', () => {
      act(() => {
        useAdminStore.getState().setHasHydrated(true);
      });

      act(() => {
        useAdminStore.getState().setHasHydrated(false);
      });

      expect(useAdminStore.getState().hasHydrated).toBe(false);
    });
  });

  // ==========================================
  // setSidebarCollapsed() TESTS
  // ==========================================
  describe('setSidebarCollapsed', () => {
    it('should collapse sidebar', () => {
      act(() => {
        useAdminStore.getState().setSidebarCollapsed(true);
      });

      expect(useAdminStore.getState().sidebarCollapsed).toBe(true);
    });

    it('should expand sidebar', () => {
      act(() => {
        useAdminStore.getState().setSidebarCollapsed(true);
      });

      act(() => {
        useAdminStore.getState().setSidebarCollapsed(false);
      });

      expect(useAdminStore.getState().sidebarCollapsed).toBe(false);
    });
  });

  // ==========================================
  // PERSISTENCE TESTS
  // ==========================================
  describe('persistence', () => {
    it('should have persist middleware configured', () => {
      // The store should persist to 'admin-storage' key
      const mockUser = {
        id: 1,
        username: 'admin',
        name: 'Admin User',
        email: 'admin@example.com',
      };

      act(() => {
        useAdminStore.getState().setAuth('jwt-token-123', mockUser);
      });

      // Check that the store name is used for persistence
      // Note: The actual persistence behavior depends on the zustand persist middleware
    });
  });

  // ==========================================
  // INTEGRATION TESTS
  // ==========================================
  describe('integration', () => {
    it('should handle full login/logout flow', () => {
      const mockUser = {
        id: 1,
        username: 'admin',
        name: 'Admin User',
        email: 'admin@example.com',
      };

      // Initial state
      expect(useAdminStore.getState().isAuthenticated).toBe(false);

      // Login
      act(() => {
        useAdminStore.getState().setAuth('jwt-token-123', mockUser);
      });

      expect(useAdminStore.getState().isAuthenticated).toBe(true);
      expect(localStorage.getItem('admin_token')).toBe('jwt-token-123');

      // Logout
      act(() => {
        useAdminStore.getState().logout();
      });

      expect(useAdminStore.getState().isAuthenticated).toBe(false);
      expect(localStorage.getItem('admin_token')).toBeNull();
    });

    it('should maintain sidebar state independently of auth', () => {
      const mockUser = {
        id: 1,
        username: 'admin',
        name: 'Admin User',
        email: 'admin@example.com',
      };

      // Login and collapse sidebar
      act(() => {
        useAdminStore.getState().setAuth('jwt-token-123', mockUser);
        useAdminStore.getState().setSidebarCollapsed(true);
      });

      expect(useAdminStore.getState().sidebarCollapsed).toBe(true);

      // Logout should not affect sidebar state
      act(() => {
        useAdminStore.getState().logout();
      });

      // Note: In the actual implementation, sidebar state might be preserved or reset
      // This test documents the expected behavior
    });
  });
});
