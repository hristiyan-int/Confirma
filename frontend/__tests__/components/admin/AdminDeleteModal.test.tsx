import { render, screen, fireEvent } from '@testing-library/react';
import AdminDeleteModal from '@/components/admin/AdminDeleteModal';

describe('AdminDeleteModal', () => {
  const defaultProps = {
    screenSize: 'md' as const,
    isOpen: true,
    count: 1,
    onClose: jest.fn(),
    onConfirm: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ==========================================
  // RENDERING TESTS
  // ==========================================
  describe('rendering', () => {
    it('should render when isOpen is true', () => {
      render(<AdminDeleteModal {...defaultProps} />);

      expect(screen.getByText('Изтриване на резервация')).toBeInTheDocument();
    });

    it('should not render when isOpen is false', () => {
      render(<AdminDeleteModal {...defaultProps} isOpen={false} />);

      expect(screen.queryByText('Изтриване на резервация')).not.toBeInTheDocument();
    });

    it('should render cancel button', () => {
      render(<AdminDeleteModal {...defaultProps} />);

      expect(screen.getByText('Отказ')).toBeInTheDocument();
    });

    it('should render delete button', () => {
      render(<AdminDeleteModal {...defaultProps} />);

      expect(screen.getByText('Изтрий')).toBeInTheDocument();
    });
  });

  // ==========================================
  // BOOKING ENTITY TYPE TESTS
  // ==========================================
  describe('booking entity type', () => {
    it('should show singular booking title for count 1', () => {
      render(<AdminDeleteModal {...defaultProps} count={1} entityType="booking" />);

      expect(screen.getByText('Изтриване на резервация')).toBeInTheDocument();
    });

    it('should show plural booking title for count > 1', () => {
      render(<AdminDeleteModal {...defaultProps} count={5} entityType="booking" />);

      expect(screen.getByText('Изтриване на резервации')).toBeInTheDocument();
    });

    it('should show singular booking message for count 1', () => {
      render(<AdminDeleteModal {...defaultProps} count={1} entityType="booking" />);

      expect(screen.getByText(/Сигурни ли сте, че искате да изтриете тази резервация/)).toBeInTheDocument();
    });

    it('should show plural booking message for count > 1', () => {
      render(<AdminDeleteModal {...defaultProps} count={3} entityType="booking" />);

      expect(screen.getByText(/Сигурни ли сте, че искате да изтриете 3 резервации/)).toBeInTheDocument();
    });
  });

  // ==========================================
  // USER ENTITY TYPE TESTS
  // ==========================================
  describe('user entity type', () => {
    it('should show singular user title for count 1', () => {
      render(<AdminDeleteModal {...defaultProps} count={1} entityType="user" />);

      expect(screen.getByText('Изтриване на потребител')).toBeInTheDocument();
    });

    it('should show plural user title for count > 1', () => {
      render(<AdminDeleteModal {...defaultProps} count={3} entityType="user" />);

      expect(screen.getByText('Изтриване на потребители')).toBeInTheDocument();
    });

    it('should show singular user message for count 1', () => {
      render(<AdminDeleteModal {...defaultProps} count={1} entityType="user" />);

      expect(screen.getByText(/Сигурни ли сте, че искате да изтриете този потребител/)).toBeInTheDocument();
    });

    it('should show plural user message for count > 1', () => {
      render(<AdminDeleteModal {...defaultProps} count={2} entityType="user" />);

      expect(screen.getByText(/Сигурни ли сте, че искате да изтриете 2 потребители/)).toBeInTheDocument();
    });
  });

  // ==========================================
  // API KEY ENTITY TYPE TESTS
  // ==========================================
  describe('api-key entity type', () => {
    it('should show singular api-key title for count 1', () => {
      render(<AdminDeleteModal {...defaultProps} count={1} entityType="api-key" />);

      expect(screen.getByText('Изтриване на API ключ')).toBeInTheDocument();
    });

    it('should show plural api-key title for count > 1', () => {
      render(<AdminDeleteModal {...defaultProps} count={4} entityType="api-key" />);

      expect(screen.getByText('Изтриване на API ключове')).toBeInTheDocument();
    });

    it('should show singular api-key message for count 1', () => {
      render(<AdminDeleteModal {...defaultProps} count={1} entityType="api-key" />);

      expect(screen.getByText(/Сигурни ли сте, че искате да изтриете този API ключ/)).toBeInTheDocument();
    });

    it('should show plural api-key message for count > 1', () => {
      render(<AdminDeleteModal {...defaultProps} count={2} entityType="api-key" />);

      expect(screen.getByText(/Сигурни ли сте, че искате да изтриете 2 API ключа/)).toBeInTheDocument();
    });
  });

  // ==========================================
  // INTERACTION TESTS
  // ==========================================
  describe('interactions', () => {
    it('should call onClose when cancel button is clicked', () => {
      const onClose = jest.fn();
      render(<AdminDeleteModal {...defaultProps} onClose={onClose} />);

      fireEvent.click(screen.getByText('Отказ'));

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should call onConfirm when delete button is clicked', () => {
      const onConfirm = jest.fn();
      render(<AdminDeleteModal {...defaultProps} onConfirm={onConfirm} />);

      fireEvent.click(screen.getByText('Изтрий'));

      expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it('should call onClose when backdrop is clicked', () => {
      const onClose = jest.fn();
      const { container } = render(<AdminDeleteModal {...defaultProps} onClose={onClose} />);

      // Click on the backdrop (first child)
      fireEvent.click(container.firstChild as Element);

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should not call onClose when modal content is clicked', () => {
      const onClose = jest.fn();
      render(<AdminDeleteModal {...defaultProps} onClose={onClose} />);

      // Click on modal content (title)
      fireEvent.click(screen.getByText('Изтриване на резервация'));

      expect(onClose).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // SCREEN SIZE RESPONSIVE TESTS
  // ==========================================
  describe('screen size responsiveness', () => {
    it('should render with sm screen size', () => {
      render(<AdminDeleteModal {...defaultProps} screenSize="sm" />);

      expect(screen.getByText('Изтриване на резервация')).toBeInTheDocument();
    });

    it('should render with lg screen size', () => {
      render(<AdminDeleteModal {...defaultProps} screenSize="lg" />);

      expect(screen.getByText('Изтриване на резервация')).toBeInTheDocument();
    });

    it('should render with xl screen size', () => {
      render(<AdminDeleteModal {...defaultProps} screenSize="xl" />);

      expect(screen.getByText('Изтриване на резервация')).toBeInTheDocument();
    });
  });

  // ==========================================
  // DEFAULT PROPS TESTS
  // ==========================================
  describe('default props', () => {
    it('should default to booking entity type', () => {
      render(<AdminDeleteModal {...defaultProps} />);

      expect(screen.getByText('Изтриване на резервация')).toBeInTheDocument();
    });
  });

  // ==========================================
  // MESSAGE FORMAT TESTS
  // ==========================================
  describe('message formatting', () => {
    it('should include count in bulk messages', () => {
      render(<AdminDeleteModal {...defaultProps} count={10} />);

      expect(screen.getByText(/10 резервации/)).toBeInTheDocument();
    });

    it('should include "cannot be undone" warning', () => {
      render(<AdminDeleteModal {...defaultProps} />);

      expect(screen.getByText(/не може да бъде отменено/)).toBeInTheDocument();
    });
  });

  // ==========================================
  // STYLE TESTS
  // ==========================================
  describe('styles', () => {
    it('should have backdrop blur effect', () => {
      const { container } = render(<AdminDeleteModal {...defaultProps} />);
      const backdrop = container.firstChild as HTMLElement;

      expect(backdrop.style.backdropFilter).toBe('blur(4px)');
    });

    it('should have fixed positioning', () => {
      const { container } = render(<AdminDeleteModal {...defaultProps} />);
      const backdrop = container.firstChild as HTMLElement;

      expect(backdrop.style.position).toBe('fixed');
    });

    it('should have high z-index', () => {
      const { container } = render(<AdminDeleteModal {...defaultProps} />);
      const backdrop = container.firstChild as HTMLElement;

      expect(backdrop.style.zIndex).toBe('50');
    });

    it('should have scale-in animation class', () => {
      const { container } = render(<AdminDeleteModal {...defaultProps} />);
      const modal = container.querySelector('.animate-scale-in');

      expect(modal).toBeInTheDocument();
    });
  });

  // ==========================================
  // BUTTON HOVER TESTS
  // ==========================================
  describe('button hover effects', () => {
    it('should change cancel button background on hover', () => {
      render(<AdminDeleteModal {...defaultProps} />);
      const cancelButton = screen.getByText('Отказ');

      fireEvent.mouseEnter(cancelButton);
      expect(cancelButton.style.backgroundColor).toBe('rgb(248, 250, 252)');

      fireEvent.mouseLeave(cancelButton);
      expect(cancelButton.style.backgroundColor).toBe('white');
    });

    it('should change delete button background on hover', () => {
      render(<AdminDeleteModal {...defaultProps} />);
      const deleteButton = screen.getByText('Изтрий');

      fireEvent.mouseEnter(deleteButton);
      expect(deleteButton.style.backgroundColor).toBe('rgb(239, 68, 68)');

      fireEvent.mouseLeave(deleteButton);
      expect(deleteButton.style.backgroundColor).toBe('rgb(248, 113, 113)');
    });
  });
});
