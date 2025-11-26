import { rv, glassStyle, gradientBg, adminStyles } from '@/lib/admin-styles';
import { ScreenSize } from '@/types/admin';

describe('admin-styles', () => {
  // ==========================================
  // rv() RESPONSIVE VALUE TESTS
  // ==========================================
  describe('rv (responsive value)', () => {
    it('should return sm value for sm screen size', () => {
      expect(rv('sm', 10, 20, 30, 40)).toBe(10);
    });

    it('should return md value for md screen size', () => {
      expect(rv('md', 10, 20, 30, 40)).toBe(20);
    });

    it('should return lg value for lg screen size', () => {
      expect(rv('lg', 10, 20, 30, 40)).toBe(30);
    });

    it('should return xl value for xl screen size', () => {
      expect(rv('xl', 10, 20, 30, 40)).toBe(40);
    });

    it('should return md value for unknown screen size', () => {
      expect(rv('unknown' as ScreenSize, 10, 20, 30, 40)).toBe(20);
    });

    it('should handle string values', () => {
      expect(rv('sm', '10px', '20px', '30px', '40px')).toBe('10px');
      expect(rv('lg', '10px', '20px', '30px', '40px')).toBe('30px');
    });

    it('should handle mixed number and string values', () => {
      expect(rv('sm', 10, '20rem', 30, '40rem')).toBe(10);
      expect(rv('xl', 10, '20rem', 30, '40rem')).toBe('40rem');
    });

    it('should handle zero values', () => {
      expect(rv('sm', 0, 20, 30, 40)).toBe(0);
    });

    it('should handle negative values', () => {
      expect(rv('sm', -10, 20, 30, 40)).toBe(-10);
    });
  });

  // ==========================================
  // glassStyle TESTS
  // ==========================================
  describe('glassStyle', () => {
    it('should have backgroundColor property', () => {
      expect(glassStyle.backgroundColor).toBe('rgba(255, 255, 255, 0.6)');
    });

    it('should have backdropFilter property', () => {
      expect(glassStyle.backdropFilter).toBe('blur(20px)');
    });

    it('should have WebkitBackdropFilter property', () => {
      expect(glassStyle.WebkitBackdropFilter).toBe('blur(20px)');
    });

    it('should have border property', () => {
      expect(glassStyle.border).toBe('1px solid rgba(255, 255, 255, 0.4)');
    });

    it('should be an object with 4 properties', () => {
      expect(Object.keys(glassStyle)).toHaveLength(4);
    });
  });

  // ==========================================
  // gradientBg TESTS
  // ==========================================
  describe('gradientBg', () => {
    it('should be a linear gradient string', () => {
      expect(gradientBg).toContain('linear-gradient');
    });

    it('should have correct direction', () => {
      expect(gradientBg).toContain('to bottom right');
    });

    it('should contain color stops', () => {
      expect(gradientBg).toContain('#C5DFF8');
      expect(gradientBg).toContain('#D6E9F5');
      expect(gradientBg).toContain('#E8F3F8');
    });
  });

  // ==========================================
  // adminStyles TESTS
  // ==========================================
  describe('adminStyles', () => {
    it('should contain scaleIn keyframe', () => {
      expect(adminStyles).toContain('@keyframes scaleIn');
    });

    it('should contain scaleOut keyframe', () => {
      expect(adminStyles).toContain('@keyframes scaleOut');
    });

    it('should contain highlightFade keyframe', () => {
      expect(adminStyles).toContain('@keyframes highlightFade');
    });

    it('should contain bookingHighlight keyframe', () => {
      expect(adminStyles).toContain('@keyframes bookingHighlight');
    });

    it('should contain animate-scale-in class', () => {
      expect(adminStyles).toContain('.animate-scale-in');
    });

    it('should contain animate-scale-out class', () => {
      expect(adminStyles).toContain('.animate-scale-out');
    });

    it('should contain animate-highlight-fade class', () => {
      expect(adminStyles).toContain('.animate-highlight-fade');
    });

    it('should contain animate-booking-highlight class', () => {
      expect(adminStyles).toContain('.animate-booking-highlight');
    });

    it('should contain custom-checkbox styles', () => {
      expect(adminStyles).toContain('.custom-checkbox');
    });

    it('should contain mobile responsive styles', () => {
      expect(adminStyles).toContain('@media (max-width: 640px)');
      expect(adminStyles).toContain('.hide-mobile');
      expect(adminStyles).toContain('.mobile-stack');
      expect(adminStyles).toContain('.mobile-full-width');
    });

    it('should contain tablet responsive styles', () => {
      expect(adminStyles).toContain('@media (max-width: 768px)');
      expect(adminStyles).toContain('.hide-tablet');
    });

    it('should contain desktop responsive styles', () => {
      expect(adminStyles).toContain('@media (min-width: 1024px)');
      expect(adminStyles).toContain('.desktop-text-base');
    });

    it('should contain xl responsive styles', () => {
      expect(adminStyles).toContain('@media (min-width: 1280px)');
      expect(adminStyles).toContain('.xl-text-lg');
    });

    it('should contain xxl responsive styles', () => {
      expect(adminStyles).toContain('@media (min-width: 1440px)');
      expect(adminStyles).toContain('.xxl-text-xl');
    });

    it('should remove default focus outlines', () => {
      expect(adminStyles).toContain('input:focus, select:focus, button:focus');
      expect(adminStyles).toContain('outline: none');
    });

    it('should style placeholder text', () => {
      expect(adminStyles).toContain('input::placeholder');
      expect(adminStyles).toContain('color: #94a3b8');
    });
  });
});
