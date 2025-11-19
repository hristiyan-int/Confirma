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
  setAuth: (token: string, user: AdminUser) => void;
  logout: () => void;
}

export const useAdminStore = create<AdminState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      user: null,
      token: null,
      setAuth: (token: string, user: AdminUser) => {
        localStorage.setItem('admin_token', token);
        set({ isAuthenticated: true, user, token });
      },
      logout: () => {
        localStorage.removeItem('admin_token');
        set({ isAuthenticated: false, user: null, token: null });
      },
    }),
    {
      name: 'admin-storage',
    }
  )
);
