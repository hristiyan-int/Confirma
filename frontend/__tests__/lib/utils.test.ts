import { cn, formatHour, formatTimeDisplay, generateDatetime, formatDateToAPI, isToday, isPastDate, debounce } from '@/lib/utils';

describe('utils', () => {
  // ==========================================
  // cn() TESTS
  // ==========================================
  describe('cn (class name merger)', () => {
    it('should merge simple class names', () => {
      expect(cn('foo', 'bar')).toBe('foo bar');
    });

    it('should handle conditional classes', () => {
      expect(cn('foo', true && 'bar')).toBe('foo bar');
      expect(cn('foo', false && 'bar')).toBe('foo');
    });

    it('should handle array of classes', () => {
      expect(cn(['foo', 'bar'])).toBe('foo bar');
    });

    it('should handle object with boolean values', () => {
      expect(cn({ foo: true, bar: false, baz: true })).toBe('foo baz');
    });

    it('should handle undefined and null values', () => {
      expect(cn('foo', undefined, null, 'bar')).toBe('foo bar');
    });

    it('should handle empty input', () => {
      expect(cn()).toBe('');
    });

    it('should handle mixed inputs', () => {
      expect(cn('foo', ['bar', 'baz'], { qux: true })).toBe('foo bar baz qux');
    });
  });

  // ==========================================
  // formatHour() TESTS
  // ==========================================
  describe('formatHour', () => {
    it('should format single digit hour with leading zero', () => {
      expect(formatHour(9)).toBe('09:00');
    });

    it('should format double digit hour correctly', () => {
      expect(formatHour(14)).toBe('14:00');
    });

    it('should format midnight correctly', () => {
      expect(formatHour(0)).toBe('00:00');
    });

    it('should format 23:00 correctly', () => {
      expect(formatHour(23)).toBe('23:00');
    });

    it('should format noon correctly', () => {
      expect(formatHour(12)).toBe('12:00');
    });
  });

  // ==========================================
  // formatTimeDisplay() TESTS
  // ==========================================
  describe('formatTimeDisplay', () => {
    it('should format time in 24-hour format', () => {
      expect(formatTimeDisplay(9)).toBe('09:00');
      expect(formatTimeDisplay(15)).toBe('15:00');
    });

    it('should handle edge cases', () => {
      expect(formatTimeDisplay(0)).toBe('00:00');
      expect(formatTimeDisplay(23)).toBe('23:00');
    });
  });

  // ==========================================
  // generateDatetime() TESTS
  // ==========================================
  describe('generateDatetime', () => {
    it('should generate datetime string from date and hour', () => {
      const date = new Date(2025, 5, 15); // June 15, 2025
      expect(generateDatetime(date, 10)).toBe('2025-06-15 10:00:00');
    });

    it('should pad month correctly', () => {
      const date = new Date(2025, 0, 5); // January 5, 2025
      expect(generateDatetime(date, 9)).toBe('2025-01-05 09:00:00');
    });

    it('should pad day correctly', () => {
      const date = new Date(2025, 11, 3); // December 3, 2025
      expect(generateDatetime(date, 14)).toBe('2025-12-03 14:00:00');
    });

    it('should handle midnight', () => {
      const date = new Date(2025, 6, 20);
      expect(generateDatetime(date, 0)).toBe('2025-07-20 00:00:00');
    });

    it('should handle end of day', () => {
      const date = new Date(2025, 6, 20);
      expect(generateDatetime(date, 23)).toBe('2025-07-20 23:00:00');
    });
  });

  // ==========================================
  // formatDateToAPI() TESTS
  // ==========================================
  describe('formatDateToAPI', () => {
    it('should format date to YYYY-MM-DD', () => {
      const date = new Date(2025, 5, 15);
      expect(formatDateToAPI(date)).toBe('2025-06-15');
    });

    it('should pad month and day correctly', () => {
      const date = new Date(2025, 0, 5);
      expect(formatDateToAPI(date)).toBe('2025-01-05');
    });

    it('should handle December correctly', () => {
      const date = new Date(2025, 11, 31);
      expect(formatDateToAPI(date)).toBe('2025-12-31');
    });

    it('should handle leap year date', () => {
      const date = new Date(2024, 1, 29);
      expect(formatDateToAPI(date)).toBe('2024-02-29');
    });
  });

  // ==========================================
  // isToday() TESTS
  // ==========================================
  describe('isToday', () => {
    it('should return true for today', () => {
      const today = new Date();
      expect(isToday(today)).toBe(true);
    });

    it('should return false for yesterday', () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      expect(isToday(yesterday)).toBe(false);
    });

    it('should return false for tomorrow', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      expect(isToday(tomorrow)).toBe(false);
    });

    it('should handle different times on same day', () => {
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      expect(isToday(today)).toBe(true);
    });

    it('should return false for same day different year', () => {
      const lastYear = new Date();
      lastYear.setFullYear(lastYear.getFullYear() - 1);
      expect(isToday(lastYear)).toBe(false);
    });
  });

  // ==========================================
  // isPastDate() TESTS
  // ==========================================
  describe('isPastDate', () => {
    it('should return true for yesterday', () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      expect(isPastDate(yesterday)).toBe(true);
    });

    it('should return false for today', () => {
      const today = new Date();
      expect(isPastDate(today)).toBe(false);
    });

    it('should return false for tomorrow', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      expect(isPastDate(tomorrow)).toBe(false);
    });

    it('should return true for a date in the past', () => {
      const past = new Date(2020, 0, 1);
      expect(isPastDate(past)).toBe(true);
    });

    it('should return false for a date in the future', () => {
      const future = new Date(2099, 11, 31);
      expect(isPastDate(future)).toBe(false);
    });

    it('should ignore time component', () => {
      const todayMorning = new Date();
      todayMorning.setHours(0, 0, 0, 0);
      expect(isPastDate(todayMorning)).toBe(false);

      const todayNight = new Date();
      todayNight.setHours(23, 59, 59, 999);
      expect(isPastDate(todayNight)).toBe(false);
    });
  });

  // ==========================================
  // debounce() TESTS
  // ==========================================
  describe('debounce', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should delay function execution', () => {
      const func = jest.fn();
      const debouncedFunc = debounce(func, 100);

      debouncedFunc();
      expect(func).not.toHaveBeenCalled();

      jest.advanceTimersByTime(100);
      expect(func).toHaveBeenCalledTimes(1);
    });

    it('should only execute once for rapid calls', () => {
      const func = jest.fn();
      const debouncedFunc = debounce(func, 100);

      debouncedFunc();
      debouncedFunc();
      debouncedFunc();

      jest.advanceTimersByTime(100);
      expect(func).toHaveBeenCalledTimes(1);
    });

    it('should pass arguments to the debounced function', () => {
      const func = jest.fn();
      const debouncedFunc = debounce(func, 100);

      debouncedFunc('arg1', 'arg2');

      jest.advanceTimersByTime(100);
      expect(func).toHaveBeenCalledWith('arg1', 'arg2');
    });

    it('should use the last call arguments', () => {
      const func = jest.fn();
      const debouncedFunc = debounce(func, 100);

      debouncedFunc('first');
      debouncedFunc('second');
      debouncedFunc('third');

      jest.advanceTimersByTime(100);
      expect(func).toHaveBeenCalledWith('third');
    });

    it('should reset timer on each call', () => {
      const func = jest.fn();
      const debouncedFunc = debounce(func, 100);

      debouncedFunc();
      jest.advanceTimersByTime(50);
      debouncedFunc();
      jest.advanceTimersByTime(50);
      expect(func).not.toHaveBeenCalled();

      jest.advanceTimersByTime(50);
      expect(func).toHaveBeenCalledTimes(1);
    });

    it('should allow multiple executions after delay', () => {
      const func = jest.fn();
      const debouncedFunc = debounce(func, 100);

      debouncedFunc('first');
      jest.advanceTimersByTime(100);
      expect(func).toHaveBeenCalledTimes(1);
      expect(func).toHaveBeenLastCalledWith('first');

      debouncedFunc('second');
      jest.advanceTimersByTime(100);
      expect(func).toHaveBeenCalledTimes(2);
      expect(func).toHaveBeenLastCalledWith('second');
    });
  });
});
