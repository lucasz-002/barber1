export const BARBER_COLORS = {
  gold: '#C8A45D',
  dark: '#0B0B0B',
  card: '#171717',
  light: '#F3EFE7',
  muted: '#AAAAAA',
  border: '#333333',
  inputBorder: '#444444',

  green: '#4ADE80',
  red: '#F87171',
  warning: '#FBBF24',
  info: '#60A5FA',

  selected: '#29251D',
  overlay: 'rgba(0,0,0,0.85)',
} as const;

export const BREAKPOINTS = {
  tablet: 600,
  desktop: 1024,
  largeDesktop: 1440,
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const RADIUS = {
  sm: 6,
  md: 10,
  lg: 12,
  xl: 16,
  full: 999,
} as const;

export const TYPOGRAPHY = {
  caption: 12,
  small: 13,
  body: 14,
  subtitle: 18,
  title: 28,
  heading: 34,
} as const;

export const LAYOUT = {
  maxContentWidth: 1200,
  maxFinancialWidth: 1100,
  maxModalWidth: 600,
  minTouchSize: 48,
} as const;