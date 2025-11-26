import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AdminUser {
  id: number;
  username: string;
  name: string;
  email: string;
}

interface AdminState {
  isAuthenticated: boolean;
  user: AdminUser | null;
  token: string | null;
  hasHydrated: boolean;
  sidebarCollapsed: boolean;
  setAuth: (token: string, user: AdminUser) => void;
  logout: () => void;
  setHasHydrated: (state: boolean) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
}

export const useAdminStore = create<AdminState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      user: null,
      token: null,
      hasHydrated: false,
      sidebarCollapsed: false,
      setAuth: (token: string, user: AdminUser) => {
        localStorage.setItem('admin_token', token);
        set({ isAuthenticated: true, user, token });
      },
      logout: () => {
        localStorage.removeItem('admin_token');
        set({ isAuthenticated: false, user: null, token: null });
      },
      setHasHydrated: (state: boolean) => {
        set({ hasHydrated: state });
      },
      setSidebarCollapsed: (collapsed: boolean) => {
        set({ sidebarCollapsed: collapsed });
      },
    }),
    {
      name: 'admin-storage',
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
