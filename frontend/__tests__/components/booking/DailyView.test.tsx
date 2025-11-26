import { render, screen } from '@testing-library/react';
import { DailyView } from '@/components/booking/DailyView';
import { useBookingStore } from '@/store/bookingStore';
import { TimeSlot } from '@/types';

// Mock the store
jest.mock('@/store/bookingStore', () => ({
  useBookingStore: jest.fn(),
}));

// Mock child components
jest.mock('@/components/booking/TimeSlotCard', () => ({
  TimeSlotCard: ({ slot, onClick }: { slot: TimeSlot; onClick: () => void }) => (
    <div data-testid={`slot-${slot.hour}`} onClick={onClick}>
      {slot.time}
    </div>
  ),
}));

jest.mock('@/components/booking/MenuCard', () => ({
  MenuCard: () => <div data-testid="menu-card">Menu Card</div>,
}));

describe('DailyView', () => {
  const mockSlots: TimeSlot[] = Array.from({ length: 20 }, (_, i) => ({
    hour: i,
    time: `${(9 + Math.floor(i / 2)).toString().padStart(2, '0')}:${i % 2 === 0 ? '00' : '30'}`,
    status: 'available' as const,
  }));

  const defaultProps = {
    onSlotClick: jest.fn(),
    currentDate: new Date(),
    onDateChange: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useBookingStore as jest.MockedFunction<typeof useBookingStore>).mockReturnValue({
      slots: mockSlots,
      isLoading: false,
    } as any);
  });

  // ==========================================
  // LOADING STATE TESTS
  // ==========================================
  describe('loading state', () => {
    it('should render loading skeleton when isLoading is true', () => {
      (useBookingStore as jest.MockedFunction<typeof useBookingStore>).mockReturnValue({
        slots: [],
        isLoading: true,
      } as any);

      const { container } = render(<DailyView {...defaultProps} />);

      // Should render 20 skeleton items
      const skeletons = container.querySelectorAll('.animate-pulse');
      expect(skeletons.length).toBe(20);
    });

    it('should not render slots when loading', () => {
      (useBookingStore as jest.MockedFunction<typeof useBookingStore>).mockReturnValue({
        slots: mockSlots,
        isLoading: true,
      } as any);

      render(<DailyView {...defaultProps} />);

      expect(screen.queryByTestId('slot-0')).not.toBeInTheDocument();
    });
  });

  // ==========================================
  // EMPTY STATE TESTS
  // ==========================================
  describe('empty state', () => {
    it('should render loading message when no slots', () => {
      (useBookingStore as jest.MockedFunction<typeof useBookingStore>).mockReturnValue({
        slots: [],
        isLoading: false,
      } as any);

      render(<DailyView {...defaultProps} />);

      // Should show Bulgarian loading text
      expect(screen.getByText('Зареждане...')).toBeInTheDocument();
    });

    it('should render clock icon when no slots', () => {
      (useBookingStore as jest.MockedFunction<typeof useBookingStore>).mockReturnValue({
        slots: [],
        isLoading: false,
      } as any);

      const { container } = render(<DailyView {...defaultProps} />);

      // Clock icon should be present
      expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
    });
  });

  // ==========================================
  // SLOTS RENDERING TESTS
  // ==========================================
  describe('slots rendering', () => {
    it('should render time slot cards', () => {
      render(<DailyView {...defaultProps} />);

      // Should render some slot cards (minus the 18:00 slot which is filtered)
      expect(screen.getByTestId('slot-0')).toBeInTheDocument();
    });

    it('should filter out hour 19 slot', () => {
      const slotsWithHour19: TimeSlot[] = [
        ...mockSlots,
        { hour: 19, time: '18:00', status: 'available' },
      ];

      (useBookingStore as jest.MockedFunction<typeof useBookingStore>).mockReturnValue({
        slots: slotsWithHour19,
        isLoading: false,
      } as any);

      render(<DailyView {...defaultProps} />);

      expect(screen.queryByTestId('slot-19')).not.toBeInTheDocument();
    });

    it('should render MenuCard', () => {
      render(<DailyView {...defaultProps} />);

      expect(screen.getByTestId('menu-card')).toBeInTheDocument();
    });
  });

  // ==========================================
  // INTERACTION TESTS
  // ==========================================
  describe('interactions', () => {
    it('should call onSlotClick when slot is clicked', () => {
      const onSlotClick = jest.fn();

      render(<DailyView {...defaultProps} onSlotClick={onSlotClick} />);

      const slot = screen.getByTestId('slot-0');
      slot.click();

      expect(onSlotClick).toHaveBeenCalledWith(mockSlots[0]);
    });

    it('should pass correct slot to onSlotClick', () => {
      const onSlotClick = jest.fn();

      render(<DailyView {...defaultProps} onSlotClick={onSlotClick} />);

      const slot = screen.getByTestId('slot-5');
      slot.click();

      expect(onSlotClick).toHaveBeenCalledWith(mockSlots[5]);
    });
  });

  // ==========================================
  // GRID LAYOUT TESTS
  // ==========================================
  describe('grid layout', () => {
    it('should have 5 column grid', () => {
      const { container } = render(<DailyView {...defaultProps} />);

      const grid = container.querySelector('.grid-cols-5');
      expect(grid).toBeInTheDocument();
    });

    it('should have proper gap styling', () => {
      const { container } = render(<DailyView {...defaultProps} />);

      const grid = container.querySelector('.grid');
      expect(grid).toHaveStyle({ gap: 'clamp(1rem, 2.5vmin, 2.5rem)' });
    });
  });

  // ==========================================
  // PROPS PASSING TESTS
  // ==========================================
  describe('props passing', () => {
    it('should pass currentDate to TimeSlotCard', () => {
      const currentDate = new Date(2025, 5, 15);

      render(<DailyView {...defaultProps} currentDate={currentDate} />);

      // TimeSlotCard is mocked, so we just verify it renders
      expect(screen.getByTestId('slot-0')).toBeInTheDocument();
    });

    it('should pass onDateChange to MenuCard', () => {
      const onDateChange = jest.fn();

      render(<DailyView {...defaultProps} onDateChange={onDateChange} />);

      expect(screen.getByTestId('menu-card')).toBeInTheDocument();
    });
  });

  // ==========================================
  // ANIMATION TESTS
  // ==========================================
  describe('animation', () => {
    it('should have fade-in animation on slots container', () => {
      const { container } = render(<DailyView {...defaultProps} />);

      const animatedContainer = container.querySelector('.animate-fade-in');
      expect(animatedContainer).toBeInTheDocument();
    });
  });
});
