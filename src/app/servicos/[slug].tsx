import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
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
import {
  getPublicCategory,
  getPublicServices,
} from '@/services/catalog-api';

import type {
  Category,
  Service,
} from '@/types/service';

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


export default function PublicCategoryScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();

  const [category, setCategory] = useState<Category | null>(null);
  const [services, setServices] = useState<Service[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      let active = true;

      setLoading(true);
      setError('');
      setCategory(null);
      setServices([]);

      async function fetchCatalog() {
        const categoryData = await getPublicCategory(slug);

        const servicesData = categoryData
          ? await getPublicServices(categoryData.id)
          : [];

        return {
          categoryData,
          servicesData,
        };
      }

      fetchCatalog()
        .then(({ categoryData, servicesData }) => {
          if (!active) return;

          setCategory(categoryData);
          setServices(servicesData);
          setError('');
        })
        .catch((err) => {
          if (!active) return;

          console.error(err);
          setCategory(null);
          setServices([]);
          setError('Não foi possível carregar os serviços.');
        })
        .finally(() => {
          if (active) {
            setLoading(false);
          }
        });

      return () => {
        active = false;
      };
    }, [slug])
  );

  function formatPrice(value: number) {
    return Number(value).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  }

  const image = images[slug];

  return (
    <ScrollView
      key={slug}
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.push('/')}>
          <Text style={styles.logo}>
            BARBER<Text style={styles.gold}>.</Text>
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.replace('/servicos')}
        >
          <Text style={styles.backText}>
            VOLTAR AOS SERVIÇOS
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color={GOLD}
          style={styles.loader}
        />
      ) : error ? (
        <View style={styles.empty}>
          <Text style={styles.title}>
            Algo deu errado
          </Text>

          <Text style={styles.description}>
            {error}
          </Text>
        </View>
      ) : !category ? (
        <View style={styles.empty}>
          <Text style={styles.title}>
            Categoria indisponível
          </Text>

          <Text style={styles.description}>
            Esta categoria não está disponível no momento.
          </Text>

          <Pressable
            style={styles.outlineButton}
            onPress={() => router.replace('/servicos')}
          >
            <Text style={styles.buttonText}>
              CONHECER OUTROS SERVIÇOS
            </Text>
          </Pressable>
        </View>
      ) : (
        <>          
          <View style={styles.hero}>
            {image ? (
              <OptimizedBackground
                source={{ uri: image }}
                style={StyleSheet.absoluteFill}
                maxWidth={1800}
                quality={80}
                priority="high"
                transition={0}
              >
                <View style={styles.overlay} />
              </OptimizedBackground>
            ) : null}

            <View style={styles.heroContent}>
              <Text style={styles.eyebrow}>
                NOSSOS SERVIÇOS
              </Text>

              <Text style={styles.heroTitle}>
                {category.name}
              </Text>

              <Text style={styles.heroDescription}>
                {category.description}
              </Text>
            </View>
          </View>

          <View style={styles.content}>
            <Text style={styles.eyebrow}>
              CUIDADO EM CADA DETALHE
            </Text>

            <Text style={styles.title}>
              Conheça nossos serviços
            </Text>

            {services.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.description}>
                  Nenhum serviço disponível no momento.
                </Text>
              </View>
            ) : (
              <View style={styles.grid}>
                {services.map((service) => (
                  <View
                    key={service.id}
                    style={styles.card}
                  >
                    <Text style={styles.serviceName}>
                      {service.name}
                    </Text>

                    {service.description ? (
                      <Text style={styles.description}>
                        {service.description}
                      </Text>
                    ) : null}

                    <View style={styles.details}>
                      <Text style={styles.price}>
                        {formatPrice(service.price)}
                      </Text>

                      <Text style={styles.duration}>
                        {service.duration_minutes} min
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}

            <Pressable
              style={styles.outlineButton}
              onPress={() => router.push('/contato')}
            >
              <Text style={styles.buttonText}>
                ENTRE EM CONTATO
              </Text>
            </Pressable>
          </View>
        </>
      )}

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

  hero: {
    minHeight: 320,
    backgroundColor: CARD,
    justifyContent: 'center',
    overflow: 'hidden',
  },

  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
  },

  heroContent: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    padding: 30,
    paddingVertical: 60,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 3,
    marginBottom: 15,
  },

  heroTitle: {
    color: LIGHT,
    fontSize: 46,
    fontWeight: '900',
    marginBottom: 15,
  },

  heroDescription: {
    color: LIGHT,
    fontSize: 16,
    lineHeight: 25,
    maxWidth: 600,
  },

  content: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    padding: 25,
    paddingVertical: 50,
  },

  title: {
    color: LIGHT,
    fontSize: 30,
    fontWeight: '800',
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
    gap: 16,
    marginTop: 20,
  },

  card: {
    flexGrow: 1,
    flexBasis: 280,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#303030',
    borderRadius: 8,
    padding: 24,
    gap: 12,
  },

  serviceName: {
    color: LIGHT,
    fontSize: 21,
    fontWeight: '700',
  },

  details: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#303030',
    paddingTop: 15,
    marginTop: 5,
  },

  price: {
    color: GOLD,
    fontSize: 23,
    fontWeight: '800',
  },

  duration: {
    color: MUTED,
    fontSize: 13,
  },

  outlineButton: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 5,
    padding: 16,
    marginTop: 30,
  },

  buttonText: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '700',
  },

  loader: {
    marginVertical: 80,
  },

  empty: {
    padding: 30,
    paddingVertical: 60,
    alignItems: 'center',
    gap: 10,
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