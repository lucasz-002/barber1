import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import OptimizedBackground from '@/components/optimized-background';
import { getPublicCategories } from '@/services/catalog-api';
import type { Category } from '@/types/service';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const LIGHT = '#F3EFE7';
const CARD = '#171717';
const MUTED = '#AAAAAA';

const images: Record<string, string> = {
  barbearia:
    'https://images.unsplash.com/photo-1503951914875-452162b0f3f1',

  manicure:
    'https://images.unsplash.com/photo-1604654894610-df63bc536371',
};

export default function ServicesScreen() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      let active = true;

      setLoading(true);
      setError('');

      getPublicCategories()
        .then((data) => {
          if (!active) return;

          setCategories(data);
          setError('');
        })
        .catch((err) => {
          if (!active) return;

          console.error(err);
          setCategories([]);
          setError('Não foi possível carregar as categorias.');
        })
        .finally(() => {
          if (active) {
            setLoading(false);
          }
        });

      return () => {
        active = false;
      };
    }, [])
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.push('/')}>
          <Text style={styles.logo}>
            BARBER<Text style={styles.gold}>.</Text>
          </Text>
        </Pressable>

        <Pressable onPress={() => router.push('/')}>
          <Text style={styles.backText}>
            VOLTAR AO INÍCIO
          </Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <Text style={styles.eyebrow}>
          EXPERIÊNCIA BARBER
        </Text>

        <Text style={styles.title}>
          Nossos serviços
        </Text>

        <Text style={styles.description}>
          Escolha uma categoria e conheça tudo
          o que oferecemos.
        </Text>

        {loading ? (
          <ActivityIndicator
            color={GOLD}
            size="large"
            style={styles.loader}
          />
        ) : error ? (
          <Text style={styles.error}>{error}</Text>
        ) : (
          <>
            {categories.length === 0 ? (
              <Text style={styles.description}>
                Nenhuma categoria disponível no momento.
              </Text>
            ) : null}

            <View style={styles.grid}>
              {categories.map((category) => (
                <Pressable
                  key={category.id}
                  style={({ pressed }) => [
                    styles.card,
                    pressed && { opacity: 0.8 },
                  ]}
                  onPress={() =>
                    router.push({
                      pathname: '/servicos/[slug]',
                      params: { slug: category.slug },
                    })
                  }
                >
                  
                <View style={styles.imageArea}>
                  {images[category.slug] ? (
                    <OptimizedBackground
                      source={{
                        uri: images[category.slug],
                      }}
                      style={StyleSheet.absoluteFill}
                      maxWidth={800}
                      quality={75}
                      priority="normal"
                      transition={180}
                    >
                      <View style={styles.overlay} />
                    </OptimizedBackground>
                  ) : (
                    <Text style={styles.placeholder}>
                      BARBER.
                    </Text>
                  )}
                </View>


                  <View style={styles.cardContent}>
                    <Text style={styles.cardTitle}>
                      {category.name}
                    </Text>

                    <Text style={styles.description}>
                      {category.description}
                    </Text>

                    <Text style={styles.link}>
                      CONHECER SERVIÇOS →
                    </Text>
                  </View>
                </Pressable>
              ))}

              <Pressable
                style={({ pressed }) => [
                  styles.card,
                  pressed && { opacity: 0.8 },
                ]}
                onPress={() => router.push('/servicos/bebidas')}
              >
                <View style={styles.imageArea}>
                  <Text style={styles.placeholder}>
                    BARBER.
                  </Text>
                </View>

                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle}>
                    Bebidas
                  </Text>

                  <Text style={styles.description}>
                    Uma pausa para aproveitar.
                    Conheça nossas bebidas.
                  </Text>

                  <Text style={styles.link}>
                    CONHECER BEBIDAS →
                  </Text>
                </View>
              </Pressable>
            </View>
          </>
        )}
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          BARBER. — Estilo em cada detalhe.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK,
  },

  scrollContent: {
    flexGrow: 1,
  },

  header: {
    minHeight: 76,
    paddingHorizontal: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#292929',
  },

  logo: {
    color: LIGHT,
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: 3,
  },

  gold: {
    color: GOLD,
  },

  backText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
  },

  content: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    padding: 25,
    paddingVertical: 50,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 11,
    letterSpacing: 3,
    fontWeight: '700',
    marginBottom: 15,
  },

  title: {
    color: LIGHT,
    fontSize: 42,
    fontWeight: '900',
    marginBottom: 15,
  },

  description: {
    color: MUTED,
    fontSize: 14,
    lineHeight: 23,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    marginTop: 35,
  },

  card: {
    flexGrow: 1,
    flexBasis: 300,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#303030',
    borderRadius: 8,
    overflow: 'hidden',
  },

  imageArea: {
    height: 200,
    backgroundColor: '#202020',
    alignItems: 'center',
    justifyContent: 'center',
  },

  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },

  placeholder: {
    color: GOLD,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 5,
  },

  cardContent: {
    padding: 24,
    gap: 12,
  },

  cardTitle: {
    color: LIGHT,
    fontSize: 24,
    fontWeight: '800',
  },

  link: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 10,
  },

  loader: {
    marginVertical: 60,
  },

  error: {
    color: '#F87171',
    marginVertical: 30,
  },

  footer: {
    marginTop: 'auto',
    borderTopWidth: 1,
    borderTopColor: '#292929',
    padding: 25,
    alignItems: 'center',
  },

  footerText: {
    color: MUTED,
    fontSize: 12,
  },
});
