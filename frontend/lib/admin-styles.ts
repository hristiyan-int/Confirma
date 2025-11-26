import { ScreenSize } from '@/types/admin';

export const rv = (
  screenSize: ScreenSize,
  sm: number | string,
  md: number | string,
  lg: number | string,
  xl: number | string
) => {
  switch (screenSize) {
    case 'sm': return sm;
    case 'md': return md;
    case 'lg': return lg;
    case 'xl': return xl;
    default: return md;
  }
};

export const adminStyles = `
  @keyframes scaleIn {
    from { transform: scale(0.95); opacity: 0; }
    to { transform: scale(1); opacity: 1; }
  }
  @keyframes scaleOut {
    from { transform: scale(1); opacity: 1; }
    to { transform: scale(0.95); opacity: 0; }
  }
  @keyframes highlightFade {
    0% { background-color: rgba(91, 159, 237, 0.3); }
    100% { background-color: transparent; }
  }
  .animate-scale-in {
    animation: scaleIn 200ms ease-out;
  }
  .animate-scale-out {
    animation: scaleOut 200ms ease-out forwards;
  }
  .animate-highlight-fade {
    animation: highlightFade 3s ease-out forwards;
  }
  @keyframes bookingHighlight {
    0% {
      box-shadow: 0 0 20px rgba(91, 159, 237, 0.8);
      transform: scale(1.05);
    }
    50% {
      box-shadow: 0 0 30px rgba(91, 159, 237, 1);
      transform: scale(1.08);
    }
    100% {
      box-shadow: 0 2px 4px rgba(91, 159, 237, 0.3);
      transform: scale(1);
    }
  }
  .animate-booking-highlight {
    animation: bookingHighlight 3s ease-out forwards;
  }
  input:focus, select:focus, button:focus {
    outline: none;
  }
  input::placeholder {
    color: #94a3b8;
  }
  select {
    background-image: none;
  }

  @media (max-width: 640px) {
    .hide-mobile { display: none !important; }
    .mobile-stack { flex-direction: column !important; }
    .mobile-full-width { width: 100% !important; min-width: 100% !important; flex: none !important; }
    .mobile-text-xs { font-size: 0.65rem !important; }
    .mobile-text-sm { font-size: 0.75rem !important; }
    .mobile-p-sm { padding: 0.5rem !important; }
    .mobile-gap-sm { gap: 0.375rem !important; }
  }

  @media (max-width: 768px) {
    .hide-tablet { display: none !important; }
  }
  @media (min-width: 641px) {
    .show-mobile-only { display: none !important; }
  }

  @media (min-width: 1024px) {
    .desktop-text-base { font-size: 1rem !important; }
    .desktop-p-md { padding: 1.5rem !important; }
  }

  @media (min-width: 1280px) {
    .xl-text-lg { font-size: 1.125rem !important; }
    .xl-p-lg { padding: 2rem !important; }
  }

  @media (min-width: 1440px) {
    .xxl-text-xl { font-size: 1.25rem !important; }
    .xxl-p-xl { padding: 2.5rem !important; }
  }

  .custom-checkbox {
    appearance: none;
    -webkit-appearance: none;
    width: 1.125rem;
    height: 1.125rem;
    border: 2px solid rgba(148, 163, 184, 0.6);
    border-radius: 0.375rem;
    background-color: rgba(255, 255, 255, 0.6);
    cursor: pointer;
    position: relative;
    transition: all 200ms ease;
  }
  .custom-checkbox:hover {
    border-color: #5B9FED;
    background-color: rgba(91, 159, 237, 0.1);
  }
  .custom-checkbox:checked {
    background-color: #5B9FED;
    border-color: #5B9FED;
  }
  .custom-checkbox:checked::after {
    content: '';
    position: absolute;
    left: 4px;
    top: 1px;
    width: 5px;
    height: 9px;
    border: solid white;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
  }
  .custom-checkbox:focus {
    box-shadow: 0 0 0 3px rgba(91, 159, 237, 0.3);
  }
`;

export const glassStyle = {
  backgroundColor: 'rgba(255, 255, 255, 0.6)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(255, 255, 255, 0.4)',
};

export const gradientBg = 'linear-gradient(to bottom right, #C5DFF8, #D6E9F5, #E8F3F8)';
