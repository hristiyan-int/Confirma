import axios from 'axios';
import { bookingAPI, adminAPI } from '@/lib/api';

// Mock axios
jest.mock('axios', () => {
  const mockAxios = {
    create: jest.fn(() => mockAxios),
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  };
  return mockAxios;
});

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('API Layer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ==========================================
  // BOOKING API TESTS
  // ==========================================
  describe('bookingAPI', () => {
    describe('getAvailability', () => {
      it('should fetch availability for a given date', async () => {
        const mockResponse = {
          data: {
            success: true,
            date: '2025-06-15',
            slots: [
              { hour: 9, time: '09:00', status: 'available' },
              { hour: 10, time: '10:00', status: 'reserved' },
            ],
          },
        };
        mockedAxios.get.mockResolvedValueOnce(mockResponse);

        const result = await bookingAPI.getAvailability('2025-06-15');

        expect(mockedAxios.get).toHaveBeenCalledWith('/availability/2025-06-15');
        expect(result).toEqual(mockResponse);
      });

      it('should handle errors when fetching availability', async () => {
        const error = new Error('Network error');
        mockedAxios.get.mockRejectedValueOnce(error);

        await expect(bookingAPI.getAvailability('2025-06-15')).rejects.toThrow('Network error');
      });
    });

    describe('createBooking', () => {
      it('should create a booking successfully', async () => {
        const bookingData = {
          start_time: '2025-06-15 10:00:00',
          end_time: '2025-06-15 11:00:00',
          user_name: 'Test User',
          invitee_emails: ['test@example.com'],
        };

        const mockResponse = {
          data: {
            success: true,
            booking: {
              id: 1,
              ...bookingData,
              created_at: '2025-06-14T10:00:00.000Z',
            },
            message: 'Booking created successfully',
          },
        };
        mockedAxios.post.mockResolvedValueOnce(mockResponse);

        const result = await bookingAPI.createBooking(bookingData);

        expect(mockedAxios.post).toHaveBeenCalledWith('/bookings', bookingData);
        expect(result).toEqual(mockResponse);
      });

      it('should handle validation errors', async () => {
        const error = {
          response: {
            status: 422,
            data: {
              success: false,
              message: 'Validation error',
              errors: { user_name: ['Name is required'] },
            },
          },
        };
        mockedAxios.post.mockRejectedValueOnce(error);

        await expect(bookingAPI.createBooking({} as any)).rejects.toEqual(error);
      });

      it('should handle conflict errors', async () => {
        const error = {
          response: {
            status: 409,
            data: {
              success: false,
              message: 'Time slot already booked',
            },
          },
        };
        mockedAxios.post.mockRejectedValueOnce(error);

        await expect(
          bookingAPI.createBooking({
            start_time: '2025-06-15 10:00:00',
            end_time: '2025-06-15 11:00:00',
            user_name: 'Test User',
          })
        ).rejects.toEqual(error);
      });
    });

    describe('getBooking', () => {
      it('should fetch a booking by id', async () => {
        const mockResponse = {
          data: {
            success: true,
            data: {
              id: 1,
              start_time: '2025-06-15 10:00:00',
              end_time: '2025-06-15 11:00:00',
              user_name: 'Test User',
            },
          },
        };
        mockedAxios.get.mockResolvedValueOnce(mockResponse);

        const result = await bookingAPI.getBooking(1);

        expect(mockedAxios.get).toHaveBeenCalledWith('/bookings/1');
        expect(result).toEqual(mockResponse);
      });

      it('should handle 404 error for non-existent booking', async () => {
        const error = {
          response: {
            status: 404,
            data: { success: false, message: 'Booking not found' },
          },
        };
        mockedAxios.get.mockRejectedValueOnce(error);

        await expect(bookingAPI.getBooking(999)).rejects.toEqual(error);
      });
    });

    describe('cancelBooking', () => {
      it('should cancel a booking successfully', async () => {
        const mockResponse = {
          data: {
            success: true,
            message: 'Booking cancelled successfully',
          },
        };
        mockedAxios.delete.mockResolvedValueOnce(mockResponse);

        const result = await bookingAPI.cancelBooking(1);

        expect(mockedAxios.delete).toHaveBeenCalledWith('/bookings/1');
        expect(result).toEqual(mockResponse);
      });
    });
  });

  // ==========================================
  // ADMIN API TESTS
  // ==========================================
  describe('adminAPI', () => {
    describe('login', () => {
      it('should login successfully with valid credentials', async () => {
        const credentials = { username: 'admin', password: 'password123' };
        const mockResponse = {
          data: {
            token: 'jwt-token-123',
            user: { id: 1, username: 'admin', name: 'Admin User', email: 'admin@example.com' },
          },
        };
        mockedAxios.post.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.login(credentials);

        expect(mockedAxios.post).toHaveBeenCalledWith('/admin/login', credentials);
        expect(result).toEqual(mockResponse);
      });

      it('should handle invalid credentials', async () => {
        const error = {
          response: {
            status: 401,
            data: { message: 'Invalid credentials' },
          },
        };
        mockedAxios.post.mockRejectedValueOnce(error);

        await expect(
          adminAPI.login({ username: 'admin', password: 'wrong' })
        ).rejects.toEqual(error);
      });
    });

    describe('logout', () => {
      it('should logout successfully', async () => {
        const mockResponse = { data: { success: true } };
        mockedAxios.post.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.logout();

        expect(mockedAxios.post).toHaveBeenCalledWith('/admin/logout');
        expect(result).toEqual(mockResponse);
      });
    });

    describe('getAllBookings', () => {
      it('should fetch all bookings', async () => {
        const mockResponse = {
          data: {
            data: [
              { id: 1, user_name: 'User 1', start_time: '2025-06-15 10:00:00' },
              { id: 2, user_name: 'User 2', start_time: '2025-06-15 11:00:00' },
            ],
          },
        };
        mockedAxios.get.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.getAllBookings();

        expect(mockedAxios.get).toHaveBeenCalledWith('/admin/bookings');
        expect(result).toEqual(mockResponse);
      });
    });

    describe('updateBooking', () => {
      it('should update a booking', async () => {
        const updateData = { user_name: 'Updated Name' };
        const mockResponse = {
          data: {
            data: { id: 1, user_name: 'Updated Name', start_time: '2025-06-15 10:00:00' },
          },
        };
        mockedAxios.put.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.updateBooking(1, updateData);

        expect(mockedAxios.put).toHaveBeenCalledWith('/admin/bookings/1', updateData);
        expect(result).toEqual(mockResponse);
      });
    });

    describe('deleteBooking', () => {
      it('should delete a booking', async () => {
        const mockResponse = { data: { success: true } };
        mockedAxios.delete.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.deleteBooking(1);

        expect(mockedAxios.delete).toHaveBeenCalledWith('/admin/bookings/1');
        expect(result).toEqual(mockResponse);
      });
    });

    describe('getHistory', () => {
      it('should fetch booking history with default page', async () => {
        const mockResponse = {
          data: {
            data: [],
            meta: { current_page: 1, last_page: 5 },
          },
        };
        mockedAxios.get.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.getHistory();

        expect(mockedAxios.get).toHaveBeenCalledWith('/admin/bookings/history?page=1');
        expect(result).toEqual(mockResponse);
      });

      it('should fetch booking history with specified page', async () => {
        const mockResponse = { data: { data: [], meta: {} } };
        mockedAxios.get.mockResolvedValueOnce(mockResponse);

        await adminAPI.getHistory(3);

        expect(mockedAxios.get).toHaveBeenCalledWith('/admin/bookings/history?page=3');
      });
    });

    describe('blocked slots', () => {
      it('should get blocked slots', async () => {
        const mockResponse = {
          data: {
            data: [
              { id: 1, date: '2025-06-15', start_time: '12:00', end_time: '13:00', reason: 'Maintenance' },
            ],
          },
        };
        mockedAxios.get.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.getBlockedSlots();

        expect(mockedAxios.get).toHaveBeenCalledWith('/admin/blocked-slots');
        expect(result).toEqual(mockResponse);
      });

      it('should create blocked slot', async () => {
        const slotData = {
          date: '2025-06-15',
          start_time: '12:00',
          end_time: '13:00',
          reason: 'Maintenance',
        };
        const mockResponse = { data: { data: { id: 1, ...slotData } } };
        mockedAxios.post.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.createBlockedSlot(slotData);

        expect(mockedAxios.post).toHaveBeenCalledWith('/admin/blocked-slots', slotData);
        expect(result).toEqual(mockResponse);
      });

      it('should delete blocked slot', async () => {
        const mockResponse = { data: { success: true } };
        mockedAxios.delete.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.deleteBlockedSlot(1);

        expect(mockedAxios.delete).toHaveBeenCalledWith('/admin/blocked-slots/1');
        expect(result).toEqual(mockResponse);
      });
    });

    describe('user management', () => {
      it('should get all users', async () => {
        const mockResponse = {
          data: {
            success: true,
            data: [
              { id: 1, username: 'admin', name: 'Admin', email: 'admin@example.com' },
            ],
          },
        };
        mockedAxios.get.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.getAllUsers();

        expect(mockedAxios.get).toHaveBeenCalledWith('/admin/users');
        expect(result).toEqual(mockResponse);
      });

      it('should create user', async () => {
        const userData = {
          username: 'newuser',
          name: 'New User',
          email: 'new@example.com',
          password: 'Password123!',
        };
        const mockResponse = {
          data: {
            success: true,
            message: 'User created',
            data: { id: 2, ...userData },
          },
        };
        mockedAxios.post.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.createUser(userData);

        expect(mockedAxios.post).toHaveBeenCalledWith('/admin/users', userData);
        expect(result).toEqual(mockResponse);
      });

      it('should update user', async () => {
        const updateData = { name: 'Updated Name' };
        const mockResponse = {
          data: {
            success: true,
            message: 'User updated',
            data: { id: 1, name: 'Updated Name' },
          },
        };
        mockedAxios.put.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.updateUser(1, updateData);

        expect(mockedAxios.put).toHaveBeenCalledWith('/admin/users/1', updateData);
        expect(result).toEqual(mockResponse);
      });

      it('should delete user', async () => {
        const mockResponse = { data: { success: true, message: 'User deleted' } };
        mockedAxios.delete.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.deleteUser(1);

        expect(mockedAxios.delete).toHaveBeenCalledWith('/admin/users/1');
        expect(result).toEqual(mockResponse);
      });
    });

    describe('audit logs', () => {
      it('should get audit logs without filters', async () => {
        const mockResponse = {
          data: {
            success: true,
            data: [
              { id: 1, action: 'create', entity_type: 'Booking', created_at: '2025-06-15' },
            ],
          },
        };
        mockedAxios.get.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.getAuditLogs();

        expect(mockedAxios.get).toHaveBeenCalledWith('/admin/audit-logs', { params: undefined });
        expect(result).toEqual(mockResponse);
      });

      it('should get audit logs with filters', async () => {
        const filters = {
          action: 'create',
          entity_type: 'Booking',
          start_date: '2025-06-01',
          end_date: '2025-06-30',
        };
        const mockResponse = { data: { success: true, data: [] } };
        mockedAxios.get.mockResolvedValueOnce(mockResponse);

        await adminAPI.getAuditLogs(filters);

        expect(mockedAxios.get).toHaveBeenCalledWith('/admin/audit-logs', { params: filters });
      });
    });

    describe('API keys', () => {
      it('should get API keys', async () => {
        const mockResponse = {
          data: {
            success: true,
            data: [{ id: 1, name: 'My API Key', created_at: '2025-06-15' }],
          },
        };
        mockedAxios.get.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.getApiKeys();

        expect(mockedAxios.get).toHaveBeenCalledWith('/admin/api-keys');
        expect(result).toEqual(mockResponse);
      });

      it('should create API key with name', async () => {
        const mockResponse = {
          data: {
            success: true,
            data: { id: 1, name: 'New Key', token: 'secret-token' },
            message: 'API key created',
          },
        };
        mockedAxios.post.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.createApiKey('New Key');

        expect(mockedAxios.post).toHaveBeenCalledWith('/admin/api-keys', { name: 'New Key' });
        expect(result).toEqual(mockResponse);
      });

      it('should create API key without name', async () => {
        const mockResponse = { data: { success: true, data: {} } };
        mockedAxios.post.mockResolvedValueOnce(mockResponse);

        await adminAPI.createApiKey();

        expect(mockedAxios.post).toHaveBeenCalledWith('/admin/api-keys', { name: undefined });
      });

      it('should revoke API key', async () => {
        const mockResponse = { data: { success: true, message: 'API key revoked' } };
        mockedAxios.delete.mockResolvedValueOnce(mockResponse);

        const result = await adminAPI.revokeApiKey(1);

        expect(mockedAxios.delete).toHaveBeenCalledWith('/admin/api-keys/1');
        expect(result).toEqual(mockResponse);
      });
    });
  });
});
