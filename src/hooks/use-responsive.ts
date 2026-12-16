import { useWindowDimensions } from 'react-native';

import {
  BREAKPOINTS,
  LAYOUT,
} from '@/constants/barber-theme';

export function useResponsive() {

  const { width, height, fontScale } =
    useWindowDimensions();

  const isMobile = width < BREAKPOINTS.tablet;

  const isTablet =
    width >= BREAKPOINTS.tablet &&
    width < BREAKPOINTS.desktop;

  const isDesktop =
    width >= BREAKPOINTS.desktop;

  const isLargeDesktop =
    width >= BREAKPOINTS.largeDesktop;

  const horizontalPadding = isMobile
    ? 16
    : isTablet
      ? 24
      : 32;

  const columns = isMobile
    ? 1
    : isTablet
      ? 2
      : isLargeDesktop
        ? 4
        : 3;

  const gap = isMobile ? 12 : 16;

  const contentWidth = Math.min(
    Math.max(0, width - horizontalPadding * 2),
    LAYOUT.maxContentWidth
  );

  const cardWidth = Math.max(
    0,
    (contentWidth - gap * (columns - 1))
      / columns
  );

  return {
    width,
    height,
    fontScale,

    isMobile,
    isTablet,
    isDesktop,
    isLargeDesktop,

    horizontalPadding,
    columns,
    gap,
    contentWidth,
    cardWidth,

    titleSize: isMobile ? 26 : 34,
  };

}