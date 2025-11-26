import { render } from '@testing-library/react';
import Loading from '@/components/Loading';

// Mock the admin-styles module
jest.mock('@/lib/admin-styles', () => ({
  gradientBg: 'linear-gradient(to bottom right, #C5DFF8, #D6E9F5, #E8F3F8)',
}));

describe('Loading', () => {
  // ==========================================
  // RENDERING TESTS
  // ==========================================
  describe('rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<Loading />);
      expect(container).toBeInTheDocument();
    });

    it('should render a spinner element', () => {
      const { container } = render(<Loading />);
      const spinner = container.querySelector('.loading-spinner');
      expect(spinner).toBeInTheDocument();
    });
  });

  // ==========================================
  // STYLE TESTS
  // ==========================================
  describe('styles', () => {
    it('should have full viewport height', () => {
      const { container } = render(<Loading />);
      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper.style.minHeight).toBe('100vh');
    });

    it('should have gradient background', () => {
      const { container } = render(<Loading />);
      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper.style.background).toContain('linear-gradient');
    });

    it('should be centered with flexbox', () => {
      const { container } = render(<Loading />);
      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper.style.display).toBe('flex');
      expect(wrapper.style.alignItems).toBe('center');
      expect(wrapper.style.justifyContent).toBe('center');
    });

    it('should use Inter font family', () => {
      const { container } = render(<Loading />);
      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper.style.fontFamily).toContain('Inter');
    });
  });

  // ==========================================
  // SPINNER STYLE TESTS
  // ==========================================
  describe('spinner styles', () => {
    it('should have correct spinner dimensions', () => {
      const { container } = render(<Loading />);
      const spinner = container.querySelector('.loading-spinner') as HTMLElement;
      expect(spinner.style.width).toBe('2rem');
      expect(spinner.style.height).toBe('2rem');
    });

    it('should have spinner border', () => {
      const { container } = render(<Loading />);
      const spinner = container.querySelector('.loading-spinner') as HTMLElement;
      expect(spinner.style.border).toContain('2px solid');
    });

    it('should have circular spinner', () => {
      const { container } = render(<Loading />);
      const spinner = container.querySelector('.loading-spinner') as HTMLElement;
      expect(spinner.style.borderRadius).toBe('50%');
    });

    it('should have spin animation', () => {
      const { container } = render(<Loading />);
      const spinner = container.querySelector('.loading-spinner') as HTMLElement;
      expect(spinner.style.animation).toContain('spin');
    });

    it('should have colored top border', () => {
      const { container } = render(<Loading />);
      const spinner = container.querySelector('.loading-spinner') as HTMLElement;
      // Color may be returned as RGB or hex format
      expect(['#5B9FED', 'rgb(91, 159, 237)']).toContain(spinner.style.borderTopColor);
    });
  });

  // ==========================================
  // RESPONSIVE STYLE TESTS
  // ==========================================
  describe('responsive styles', () => {
    it('should include responsive media queries in style tag', () => {
      const { container } = render(<Loading />);
      const styleTag = container.querySelector('style');
      expect(styleTag).toBeInTheDocument();
    });

    it('should include keyframes for spin animation', () => {
      const { container } = render(<Loading />);
      const styleTag = container.querySelector('style');
      expect(styleTag?.textContent).toContain('@keyframes spin');
    });

    it('should include media query for desktop (1024px)', () => {
      const { container } = render(<Loading />);
      const styleTag = container.querySelector('style');
      expect(styleTag?.textContent).toContain('@media (min-width: 1024px)');
    });

    it('should include media query for large screens (1440px)', () => {
      const { container } = render(<Loading />);
      const styleTag = container.querySelector('style');
      expect(styleTag?.textContent).toContain('@media (min-width: 1440px)');
    });

    it('should have larger spinner on desktop', () => {
      const { container } = render(<Loading />);
      const styleTag = container.querySelector('style');
      expect(styleTag?.textContent).toContain('width: 3rem');
      expect(styleTag?.textContent).toContain('height: 3rem');
    });

    it('should have even larger spinner on large screens', () => {
      const { container } = render(<Loading />);
      const styleTag = container.querySelector('style');
      expect(styleTag?.textContent).toContain('width: 4rem');
      expect(styleTag?.textContent).toContain('height: 4rem');
    });
  });
});
