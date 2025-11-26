import {
  formatDateTime,
  formatTime,
  getUserInitials,
  calculateDuration,
  formatDuration,
  getBookingPosition,
  getBookingColor,
} from '@/lib/formatting';
import { Booking, BOOKING_CONSTANTS } from '@/types/booking';

describe('formatting utilities', () => {
  // ==========================================
  // formatDateTime() TESTS
  // ==========================================
  describe('formatDateTime', () => {
    it('should format ISO datetime string to Bulgarian format', () => {
      const result = formatDateTime('2025-06-15T10:30:00.000Z');
      // Result will be in Bulgarian locale format
      expect(result).toContain('2025');
      expect(result).toContain(':');
    });

    it('should return original string on parse error', () => {
      const invalidDate = 'invalid-date';
      const result = formatDateTime(invalidDate);
      expect(result).toBe(invalidDate);
    });

    it('should handle dates with different timezones', () => {
      const result = formatDateTime('2025-01-01T00:00:00.000Z');
      expect(result).toContain('2025');
    });
  });

  // ==========================================
  // formatTime() TESTS
  // ==========================================
  describe('formatTime', () => {
    it('should format datetime to time only', () => {
      const result = formatTime('2025-06-15T10:30:00.000Z');
      // Note: Time will be adjusted for local timezone
      expect(result).toMatch(/\d{2}:\d{2}/);
    });

    it('should return empty string on parse error', () => {
      const result = formatTime('invalid-date');
      expect(result).toBe('');
    });

    it('should handle midnight', () => {
      const result = formatTime('2025-06-15T00:00:00.000Z');
      expect(result).toMatch(/\d{2}:\d{2}/);
    });
  });

  // ==========================================
  // getUserInitials() TESTS
  // ==========================================
  describe('getUserInitials', () => {
    it('should return first letters of first and last name', () => {
      expect(getUserInitials('John Doe')).toBe('JD');
    });

    it('should handle multiple names', () => {
      expect(getUserInitials('John Michael Doe')).toBe('JM');
    });

    it('should return first two characters for single name', () => {
      expect(getUserInitials('John')).toBe('JO');
    });

    it('should convert to uppercase', () => {
      expect(getUserInitials('john doe')).toBe('JD');
    });

    it('should handle short single names', () => {
      expect(getUserInitials('Jo')).toBe('JO');
    });

    it('should handle Bulgarian names', () => {
      expect(getUserInitials('Иван Петров')).toBe('ИП');
    });
  });

  // ==========================================
  // calculateDuration() TESTS
  // ==========================================
  describe('calculateDuration', () => {
    it('should calculate duration from start and end times', () => {
      const booking: Booking = {
        id: 1,
        start_time: '2025-06-15T10:00:00.000Z',
        end_time: '2025-06-15T11:00:00.000Z',
        user_name: 'Test User',
        created_at: '2025-06-15T09:00:00.000Z',
      };

      expect(calculateDuration(booking)).toBe(60);
    });

    it('should return duration property if end_time is not set', () => {
      const booking: Booking = {
        id: 1,
        start_time: '2025-06-15T10:00:00.000Z',
        user_name: 'Test User',
        duration: 45,
        created_at: '2025-06-15T09:00:00.000Z',
      };

      expect(calculateDuration(booking)).toBe(45);
    });

    it('should default to 30 minutes if no duration info', () => {
      const booking: Booking = {
        id: 1,
        start_time: '2025-06-15T10:00:00.000Z',
        user_name: 'Test User',
        created_at: '2025-06-15T09:00:00.000Z',
      };

      expect(calculateDuration(booking)).toBe(30);
    });

    it('should calculate 30 minute duration', () => {
      const booking: Booking = {
        id: 1,
        start_time: '2025-06-15T10:00:00.000Z',
        end_time: '2025-06-15T10:30:00.000Z',
        user_name: 'Test User',
        created_at: '2025-06-15T09:00:00.000Z',
      };

      expect(calculateDuration(booking)).toBe(30);
    });

    it('should calculate multi-hour duration', () => {
      const booking: Booking = {
        id: 1,
        start_time: '2025-06-15T10:00:00.000Z',
        end_time: '2025-06-15T14:00:00.000Z',
        user_name: 'Test User',
        created_at: '2025-06-15T09:00:00.000Z',
      };

      expect(calculateDuration(booking)).toBe(240);
    });
  });

  // ==========================================
  // formatDuration() TESTS
  // ==========================================
  describe('formatDuration', () => {
    it('should format minutes under 60', () => {
      const booking: Booking = {
        id: 1,
        start_time: '2025-06-15T10:00:00.000Z',
        end_time: '2025-06-15T10:30:00.000Z',
        user_name: 'Test User',
        created_at: '2025-06-15T09:00:00.000Z',
      };

      expect(formatDuration(booking)).toBe('30 мин');
    });

    it('should format exactly 1 hour', () => {
      const booking: Booking = {
        id: 1,
        start_time: '2025-06-15T10:00:00.000Z',
        end_time: '2025-06-15T11:00:00.000Z',
        user_name: 'Test User',
        created_at: '2025-06-15T09:00:00.000Z',
      };

      expect(formatDuration(booking)).toBe('1 час');
    });

    it('should format multiple full hours', () => {
      const booking: Booking = {
        id: 1,
        start_time: '2025-06-15T10:00:00.000Z',
        end_time: '2025-06-15T13:00:00.000Z',
        user_name: 'Test User',
        created_at: '2025-06-15T09:00:00.000Z',
      };

      expect(formatDuration(booking)).toBe('3 часа');
    });

    it('should format hours and minutes', () => {
      const booking: Booking = {
        id: 1,
        start_time: '2025-06-15T10:00:00.000Z',
        end_time: '2025-06-15T11:30:00.000Z',
        user_name: 'Test User',
        created_at: '2025-06-15T09:00:00.000Z',
      };

      expect(formatDuration(booking)).toBe('1ч 30м');
    });

    it('should format 15 minutes', () => {
      const booking: Booking = {
        id: 1,
        start_time: '2025-06-15T10:00:00.000Z',
        end_time: '2025-06-15T10:15:00.000Z',
        user_name: 'Test User',
        created_at: '2025-06-15T09:00:00.000Z',
      };

      expect(formatDuration(booking)).toBe('15 мин');
    });
  });

  // ==========================================
  // getBookingPosition() TESTS
  // ==========================================
  describe('getBookingPosition', () => {
    it('should calculate position and return required properties', () => {
      const booking: Booking = {
        id: 1,
        start_time: '2025-06-15T10:00:00.000Z',
        end_time: '2025-06-15T11:00:00.000Z',
        user_name: 'Test User',
        created_at: '2025-06-15T09:00:00.000Z',
      };

      const position = getBookingPosition(booking);
      expect(position.left).toBeDefined();
      expect(position.width).toBeDefined();
      expect(position.minutesFromStart).toBeDefined();
      expect(position.duration).toBe(60);
    });

    it('should use duration property when end_time not available', () => {
      const booking: Booking = {
        id: 1,
        start_time: '2025-06-15T10:00:00.000Z',
        user_name: 'Test User',
        duration: 90,
        created_at: '2025-06-15T09:00:00.000Z',
      };

      const position = getBookingPosition(booking);
      expect(position.duration).toBe(90);
    });

    it('should default to 30 minutes when no duration info', () => {
      const booking: Booking = {
        id: 1,
        start_time: '2025-06-15T10:00:00.000Z',
        user_name: 'Test User',
        created_at: '2025-06-15T09:00:00.000Z',
      };

      const position = getBookingPosition(booking);
      expect(position.duration).toBe(30);
    });

    it('should return positive left value', () => {
      const booking: Booking = {
        id: 1,
        start_time: '2025-06-15T10:00:00.000Z',
        end_time: '2025-06-15T11:00:00.000Z',
        user_name: 'Test User',
        created_at: '2025-06-15T09:00:00.000Z',
      };

      const position = getBookingPosition(booking);
      const leftValue = parseFloat(position.left);
      expect(leftValue).toBeGreaterThanOrEqual(0);
    });

    it('should return minimum width of 40px', () => {
      const booking: Booking = {
        id: 1,
        start_time: '2025-06-15T10:00:00.000Z',
        end_time: '2025-06-15T10:05:00.000Z', // 5 minute booking
        user_name: 'Test User',
        created_at: '2025-06-15T09:00:00.000Z',
      };

      const position = getBookingPosition(booking);
      const widthValue = parseFloat(position.width);
      expect(widthValue).toBeGreaterThanOrEqual(40);
    });
  });

  // ==========================================
  // getBookingColor() TESTS
  // ==========================================
  describe('getBookingColor', () => {
    it('should return blue color for index 0', () => {
      const color = getBookingColor(0);
      expect(color).toContain('blue');
    });

    it('should return purple color for index 1', () => {
      const color = getBookingColor(1);
      expect(color).toContain('purple');
    });

    it('should return cyan color for index 2', () => {
      const color = getBookingColor(2);
      expect(color).toContain('cyan');
    });

    it('should return teal color for index 3', () => {
      const color = getBookingColor(3);
      expect(color).toContain('teal');
    });

    it('should return emerald color for index 4', () => {
      const color = getBookingColor(4);
      expect(color).toContain('emerald');
    });

    it('should return rose color for index 5', () => {
      const color = getBookingColor(5);
      expect(color).toContain('rose');
    });

    it('should wrap around for index 6', () => {
      const color = getBookingColor(6);
      expect(color).toContain('blue');
    });

    it('should include gradient classes', () => {
      const color = getBookingColor(0);
      expect(color).toContain('bg-gradient-to-br');
      expect(color).toContain('from-');
      expect(color).toContain('to-');
    });

    it('should include hover classes', () => {
      const color = getBookingColor(0);
      expect(color).toContain('hover:');
    });

    it('should include backdrop blur', () => {
      const color = getBookingColor(0);
      expect(color).toContain('backdrop-blur-sm');
    });
  });
});
