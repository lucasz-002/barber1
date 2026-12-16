import { router } from 'expo-router';
import { useState } from 'react';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import OptimizedImage from '@/components/optimized-image';
import type {
  PublicProfessional,
} from '@/types/professional';

const GOLD = '#C8A45D';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

interface Props {
  professional: PublicProfessional;
  compact?: boolean;
}

export default function ProfessionalCard({
  professional,
  compact = false,
}: Props) {
  const [failedImage, setFailedImage] =
    useState<string | null>(null);

  const initials = professional.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase();

  const hasImage =
    professional.image_url &&
    failedImage !== professional.image_url;

  return (
    <View style={styles.card}>
      <View
        style={[
          styles.imageContainer,
          compact && styles.compactImage,
        ]}
      >
        {hasImage ? (
          
        <OptimizedImage
          key={professional.image_url}
          source={{
            uri: professional.image_url!,
          }}
          style={styles.image}
          contentFit="cover"
          accessibilityLabel={professional.name}
          accessible
          maxWidth={1200}
          quality={80}
          priority="low"
          transition={180}
          onError={() =>
            setFailedImage(professional.image_url)
          }
        />

        ) : (
          <View style={styles.placeholder}>
            <View style={styles.initialCircle}>
              <Text style={styles.initials}>
                {initials}
              </Text>
            </View>

            <Text style={styles.placeholderText}>
              BARBER
            </Text>
          </View>
        )}
      </View>

      <View style={styles.content}>
        <Text style={styles.specialty}>
          {professional.specialty.toUpperCase()}
        </Text>

        <Text style={styles.name}>
          {professional.name}
        </Text>

        {professional.bio ? (
          <Text style={styles.bio}>
            {professional.bio}
          </Text>
        ) : null}

        {!compact &&
        professional.services.length > 0 ? (
          <View style={styles.services}>
            <Text style={styles.servicesTitle}>
              SERVIÇOS REALIZADOS
            </Text>

            <View style={styles.tags}>
              {professional.services.map((service) => (
                <View
                  key={service.id}
                  style={styles.tag}
                >
                  <Text style={styles.tagText}>
                    {service.name}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.spacer} />

        <Pressable
          style={styles.button}
          onPress={() => router.push('/servicos')}
        >
          <Text style={styles.buttonText}>
            CONHECER SERVIÇOS
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: CARD,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#292929',
  },

  imageContainer: {
    height: 280,
    backgroundColor: '#222222',
  },

  compactImage: {
    height: 210,
  },

  image: {
    width: '100%',
    height: '100%',
  },

  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#202020',
    gap: 20,
  },

  initialCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 1,
    borderColor: GOLD,
    backgroundColor: '#29251D',
    alignItems: 'center',
    justifyContent: 'center',
  },

  initials: {
    color: GOLD,
    fontSize: 35,
    fontWeight: '700',
  },

  placeholderText: {
    color: '#777777',
    fontSize: 11,
    letterSpacing: 5,
  },

  content: {
    flex: 1,
    padding: 22,
    gap: 12,
  },

  specialty: {
    color: GOLD,
    fontSize: 11,
    letterSpacing: 2,
    fontWeight: '700',
  },

  name: {
    color: LIGHT,
    fontSize: 24,
    fontWeight: '800',
  },

  bio: {
    color: MUTED,
    fontSize: 14,
    lineHeight: 22,
  },

  services: {
    borderTopWidth: 1,
    borderTopColor: '#303030',
    paddingTop: 16,
    marginTop: 4,
    gap: 12,
  },

  servicesTitle: {
    color: MUTED,
    fontSize: 10,
    letterSpacing: 1,
    fontWeight: '700',
  },

  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  tag: {
    backgroundColor: '#242119',
    borderWidth: 1,
    borderColor: '#50432C',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },

  tagText: {
    color: GOLD,
    fontSize: 11,
  },

  spacer: {
    flex: 1,
  },

  button: {
    borderWidth: 1,
    borderColor: GOLD,
    paddingVertical: 13,
    alignItems: 'center',
    borderRadius: 4,
    marginTop: 6,
  },

  buttonText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
