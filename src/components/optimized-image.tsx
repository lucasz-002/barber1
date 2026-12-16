import { Image } from 'expo-image';

import {
  useWindowDimensions,
} from 'react-native';

import type {
  ImageProps,
} from 'expo-image';

import {
  getResponsiveImageWidth,
  optimizeImageUrl,
} from '@/lib/image-utils';

interface Props extends Omit<ImageProps, 'source'> {
  source: {
    uri: string;
  };

  targetWidth?: number;
  maxWidth?: number;
  quality?: number;
}

export default function OptimizedImage({
  source,
  targetWidth,
  maxWidth = 1800,
  quality = 80,
  contentFit = 'cover',
  cachePolicy = 'memory-disk',
  priority = 'normal',
  transition = 180,
  ...props
}: Props) {

  const { width, scale } =
    useWindowDimensions();

  const imageWidth =
    getResponsiveImageWidth(
      targetWidth ?? width,
      scale,
      maxWidth
    );

  const optimizedUri =
    optimizeImageUrl(
      source.uri,
      imageWidth,
      quality
    );

  return (
    <Image
      {...props}
      source={{ uri: optimizedUri }}
      contentFit={contentFit}
      cachePolicy={cachePolicy}
      priority={priority}
      transition={transition}
      recyclingKey={optimizedUri}
    />
  );
}