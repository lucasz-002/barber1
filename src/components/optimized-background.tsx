import type { ReactNode } from 'react';

import {
  StyleSheet,
  View,
} from 'react-native';

import type {
  StyleProp,
  ViewStyle,
} from 'react-native';

import type {
  ImageProps,
} from 'expo-image';

import OptimizedImage from
  '@/components/optimized-image';

interface Props {
  source: {
    uri: string;
  };

  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  imageStyle?: ImageProps['style'];

  priority?: 'low' | 'normal' | 'high';

  targetWidth?: number;
  maxWidth?: number;
  quality?: number;
  transition?: number;
}

export default function OptimizedBackground({
  source,
  children,
  style,
  imageStyle,
  priority = 'normal',
  targetWidth,
  maxWidth = 1800,
  quality = 80,
  transition = 180,
}: Props) {

  return (
    <View style={[styles.container, style]}>

      <OptimizedImage
        source={source}
        style={[
          styles.background,
          imageStyle,
        ]}
        targetWidth={targetWidth}
        maxWidth={maxWidth}
        quality={quality}
        priority={priority}
        transition={transition}
        contentFit="cover"
        accessible={false}
      />

      {children}

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#202020',
  },

  background: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
});