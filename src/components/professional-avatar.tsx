import { useState } from 'react';

import {
  Text,
  View,
} from 'react-native';

import type {
  StyleProp,
  ViewStyle,
  TextStyle,
} from 'react-native';

import type { ImageProps } from 'expo-image';

import OptimizedImage from
  '@/components/optimized-image';

interface Props {
  name: string;
  imageUrl: string | null;

  imageStyle?: ImageProps['style'];

  placeholderStyle?: StyleProp<ViewStyle>;

  initialStyle?: StyleProp<TextStyle>;
}

export default function ProfessionalAvatar({
  name,
  imageUrl,
  imageStyle,
  placeholderStyle,
  initialStyle,
}: Props) {

  const [failedImage, setFailedImage] =
    useState<string | null>(null);

  const uri = imageUrl?.trim() || null;

  const initial =
    name.trim().charAt(0).toUpperCase() || '?';

  const hasImage =
    uri !== null &&
    failedImage !== uri;

  if (hasImage) {
    return (
      <OptimizedImage
        key={uri}
        source={{ uri }}
        style={imageStyle}
        targetWidth={100}
        maxWidth={320}
        quality={75}
        priority="low"
        transition={150}
        contentFit="cover"
        accessible
        accessibilityLabel={`Foto de ${name}`}
        onError={() => {
          setFailedImage(uri);
        }}
      />
    );
  }

  return (
    <View
      style={placeholderStyle}
      accessible
      accessibilityLabel={`Avatar de ${name}`}
    >
      <Text style={initialStyle}>
        {initial}
      </Text>
    </View>
  );
}