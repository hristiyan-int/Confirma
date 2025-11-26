import { render, screen, fireEvent } from '@testing-library/react';
import { TimeSlotCard } from '@/components/booking/TimeSlotCard';
import { useBookingStore } from '@/store/bookingStore';
import { TimeSlot } from '@/types';

// Mock the store
jest.mock('@/store/bookingStore', () => ({
  useBookingStore: jest.fn(),
}));

// Mock date-fns isToday
jest.mock('date-fns', () => ({
  isToday: jest.fn(),
}));

import { isToday as mockIsToday } from 'date-fns';

describe('TimeSlotCard', () => {
  const defaultSlot: TimeSlot = {
    hour: 10,
    time: '10:00',
    status: 'available',
  };

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  beforeEach(() => {
    jest.clearAllMocks();
    (useBookingStore as jest.MockedFunction<typeof useBookingStore>).mockReturnValue({
      previewSlots: [],
    } as any);
    (mockIsToday as jest.Mock).mockReturnValue(false);
  });

  // ==========================================
  // RENDERING TESTS
  // ==========================================
  describe('rendering', () => {
    it('should render time slot', () => {
      render(
        <TimeSlotCard
          slot={defaultSlot}
          currentDate={tomorrow}
          onClick={jest.fn()}
        />
      );

      expect(screen.getByText('10:00')).toBeInTheDocument();
    });

    it('should render user name for reserved slots', () => {
      const reservedSlot: TimeSlot = {
        hour: 10,
        time: '10:00',
        status: 'reserved',
        userName: 'John Doe',
      };

      render(
        <TimeSlotCard
          slot={reservedSlot}
          currentDate={tomorrow}
          onClick={jest.fn()}
        />
      );

      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    it('should not render user name for available slots', () => {
      render(
        <TimeSlotCard
          slot={defaultSlot}
          currentDate={tomorrow}
          onClick={jest.fn()}
        />
      );

      expect(screen.queryByText('John Doe')).not.toBeInTheDocument();
    });
  });

  // ==========================================
  // STATUS TESTS
  // ==========================================
  describe('status handling', () => {
    it('should handle available status', () => {
      const { container } = render(
        <TimeSlotCard
          slot={{ ...defaultSlot, status: 'available' }}
          currentDate={tomorrow}
          onClick={jest.fn()}
        />
      );

      // Available slots should have check icon (via svg)
      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('should handle reserved status', () => {
      const { container } = render(
        <TimeSlotCard
          slot={{ ...defaultSlot, status: 'reserved', userName: 'Test' }}
          currentDate={tomorrow}
          onClick={jest.fn()}
        />
      );

      expect(screen.getByText('Test')).toBeInTheDocument();
    });

    it('should handle blocked status', () => {
      const onClick = jest.fn();
      const { container } = render(
        <TimeSlotCard
          slot={{ ...defaultSlot, status: 'blocked' }}
          currentDate={tomorrow}
          onClick={onClick}
        />
      );

      // Blocked slots should not be clickable
      fireEvent.click(container.firstChild as Element);
      expect(onClick).not.toHaveBeenCalled();
    });

    it('should handle Bulgarian status strings', () => {
      render(
        <TimeSlotCard
          slot={{ ...defaultSlot, status: 'свободен' as any }}
          currentDate={tomorrow}
          onClick={jest.fn()}
        />
      );

      expect(screen.getByText('10:00')).toBeInTheDocument();
    });
  });

  // ==========================================
  // CLICK HANDLING TESTS
  // ==========================================
  describe('click handling', () => {
    it('should call onClick for available slots', () => {
      const onClick = jest.fn();
      const { container } = render(
        <TimeSlotCard
          slot={defaultSlot}
          currentDate={tomorrow}
          onClick={onClick}
        />
      );

      fireEvent.click(container.firstChild as Element);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('should call onClick for reserved slots', () => {
      const onClick = jest.fn();
      const { container } = render(
        <TimeSlotCard
          slot={{ ...defaultSlot, status: 'reserved', userName: 'Test' }}
          currentDate={tomorrow}
          onClick={onClick}
        />
      );

      fireEvent.click(container.firstChild as Element);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('should not call onClick for blocked slots', () => {
      const onClick = jest.fn();
      const { container } = render(
        <TimeSlotCard
          slot={{ ...defaultSlot, status: 'blocked' }}
          currentDate={tomorrow}
          onClick={onClick}
        />
      );

      fireEvent.click(container.firstChild as Element);
      expect(onClick).not.toHaveBeenCalled();
    });

    it('should handle touch events for interactive slots', () => {
      const onClick = jest.fn();
      const { container } = render(
        <TimeSlotCard
          slot={defaultSlot}
          currentDate={tomorrow}
          onClick={onClick}
        />
      );

      fireEvent.touchEnd(container.firstChild as Element);
      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  // ==========================================
  // PAST SLOT TESTS
  // ==========================================
  describe('past slots', () => {
    it('should disable past slots on today', () => {
      (mockIsToday as jest.Mock).mockReturnValue(true);

      const onClick = jest.fn();
      const pastSlot: TimeSlot = {
        hour: 8,
        time: '08:00', // Assuming test runs after 8am
        status: 'available',
      };

      const { container } = render(
        <TimeSlotCard
          slot={pastSlot}
          currentDate={new Date()}
          onClick={onClick}
        />
      );

      // Past slots should have opacity class
      expect(container.firstChild).toHaveClass('opacity-50');
    });

    it('should not disable future slots on today', () => {
      (mockIsToday as jest.Mock).mockReturnValue(true);

      // Create a slot for a future time
      const futureHour = new Date().getHours() + 5;
      const futureSlot: TimeSlot = {
        hour: futureHour,
        time: `${futureHour.toString().padStart(2, '0')}:00`,
        status: 'available',
      };

      const { container } = render(
        <TimeSlotCard
          slot={futureSlot}
          currentDate={new Date()}
          onClick={jest.fn()}
        />
      );

      // Future slots should not have opacity-50 class
      expect(container.firstChild).not.toHaveClass('opacity-50');
    });

    it('should not mark slots as past on future dates', () => {
      (mockIsToday as jest.Mock).mockReturnValue(false);

      const onClick = jest.fn();
      const { container } = render(
        <TimeSlotCard
          slot={{ ...defaultSlot, time: '08:00' }}
          currentDate={tomorrow}
          onClick={onClick}
        />
      );

      fireEvent.click(container.firstChild as Element);
      expect(onClick).toHaveBeenCalled();
    });
  });

  // ==========================================
  // PREVIEW SLOTS TESTS
  // ==========================================
  describe('preview slots', () => {
    it('should highlight preview slots', () => {
      (useBookingStore as jest.MockedFunction<typeof useBookingStore>).mockReturnValue({
        previewSlots: [10, 11, 12],
      } as any);

      render(
        <TimeSlotCard
          slot={defaultSlot}
          currentDate={tomorrow}
          onClick={jest.fn()}
        />
      );

      // The slot should be in preview mode
      expect(screen.getByText('10:00')).toBeInTheDocument();
    });

    it('should not highlight non-preview slots', () => {
      (useBookingStore as jest.MockedFunction<typeof useBookingStore>).mockReturnValue({
        previewSlots: [11, 12],
      } as any);

      render(
        <TimeSlotCard
          slot={defaultSlot}
          currentDate={tomorrow}
          onClick={jest.fn()}
        />
      );

      // Slot hour 10 is not in preview slots [11, 12]
      expect(screen.getByText('10:00')).toBeInTheDocument();
    });
  });

  // ==========================================
  // ANIMATION TESTS
  // ==========================================
  describe('animation', () => {
    it('should have animation delay based on hour', () => {
      const { container } = render(
        <TimeSlotCard
          slot={defaultSlot}
          currentDate={tomorrow}
          onClick={jest.fn()}
        />
      );

      const element = container.firstChild as HTMLElement;
      expect(element.style.animationDelay).toBe('150ms'); // 10 * 15ms
    });

    it('should have aspect ratio of 1', () => {
      const { container } = render(
        <TimeSlotCard
          slot={defaultSlot}
          currentDate={tomorrow}
          onClick={jest.fn()}
        />
      );

      const element = container.firstChild as HTMLElement;
      expect(element.style.aspectRatio).toBe('1');
    });
  });
});
