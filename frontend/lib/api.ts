import axios, { AxiosInstance } from 'axios';
import { Booking, BookingFormData, LoginData, BlockedSlot, InvitationResult } from '@/types';
import { User, UserFormData, AuditLog, ApiKey, ApiKeyCreated } from '@/types/admin';

// Create axios instance with base configuration
const api: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Webhook-Token': process.env.NEXT_PUBLIC_N8N_WEBHOOK_TOKEN || '',
  },
  timeout: 10000, // 10 second timeout
});

// Request interceptor for adding auth token
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('admin_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for handling errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      if (typeof window !== 'undefined') {
        localStorage.removeItem('admin_token');
        // Redirect to login if on admin page
        if (window.location.pathname.includes('/admin')) {
          window.location.href = '/admin/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

// Public booking API endpoints (no auth required)
export const bookingAPI = {
  getAvailability: (date: string) =>
    api.get<{ success: boolean; date: string; slots: any[] }>(`/availability/${date}`),

  createBooking: (data: BookingFormData) =>
    api.post<{ success: boolean; booking: Booking; bookings?: Booking[]; message?: string; invitations?: InvitationResult }>('/bookings', data),

  getBooking: (id: number) =>
    api.get<{ success: boolean; data: Booking }>(`/bookings/${id}`),

  cancelBooking: (id: number) =>
    api.delete<{ success: boolean; message: string }>(`/bookings/${id}`),
};

// Admin API endpoints (auth required)
export const adminAPI = {
  login: (credentials: LoginData) =>
    api.post<{ token: string; user: any }>('/admin/login', credentials),

  logout: () =>
    api.post('/admin/logout'),

  getAllBookings: () =>
    api.get<{ data: Booking[] }>('/admin/bookings'),

  updateBooking: (id: number, data: Partial<BookingFormData>) =>
    api.put<{ data: Booking }>(`/admin/bookings/${id}`, data),

  deleteBooking: (id: number) =>
    api.delete(`/admin/bookings/${id}`),

  getHistory: (page: number = 1) =>
    api.get<{ data: Booking[]; meta: any }>(`/admin/bookings/history?page=${page}`),

  // Blocked slots
  getBlockedSlots: () =>
    api.get<{ data: BlockedSlot[] }>('/admin/blocked-slots'),

  createBlockedSlot: (data: Omit<BlockedSlot, 'id'>) =>
    api.post<{ data: BlockedSlot }>('/admin/blocked-slots', data),

  deleteBlockedSlot: (id: number) =>
    api.delete(`/admin/blocked-slots/${id}`),

  // Users management
  getAllUsers: () =>
    api.get<{ success: boolean; data: User[] }>('/admin/users'),

  createUser: (data: UserFormData) =>
    api.post<{ success: boolean; message: string; data: User }>('/admin/users', data),

  updateUser: (id: number, data: Partial<UserFormData>) =>
    api.put<{ success: boolean; message: string; data: User }>(`/admin/users/${id}`, data),

  deleteUser: (id: number) =>
    api.delete<{ success: boolean; message: string }>(`/admin/users/${id}`),

  // Audit logs
  getAuditLogs: (params?: { action?: string; entity_type?: string; start_date?: string; end_date?: string }) =>
    api.get<{ success: boolean; data: AuditLog[] }>('/admin/audit-logs', { params }),

  // API Keys management
  getApiKeys: () =>
    api.get<{ success: boolean; data: ApiKey[] }>('/admin/api-keys'),

  createApiKey: (name?: string) =>
    api.post<{ success: boolean; data: ApiKeyCreated; message: string }>('/admin/api-keys', { name }),

  revokeApiKey: (id: number) =>
    api.delete<{ success: boolean; message: string }>(`/admin/api-keys/${id}`),
};

export default api;
