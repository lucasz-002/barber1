import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import OptimizedBackground from '@/components/optimized-background';
import ProfessionalCard from '@/components/professional-card';

import {
  getPublicProfessionals,
} from '@/services/team-api';

import type {
  PublicProfessional,
  PublicProfessionalCategory,
} from '@/types/professional';

const GOLD = '#C8A45D';
const BACKGROUND = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

export default function EquipeScreen() {
  const { width } = useWindowDimensions();

  const isWide = width >= 850;

  const [professionals, setProfessionals] =
    useState<PublicProfessional[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedCategory, setSelectedCategory] =
    useState('todos');

  const [reloadKey, setReloadKey] = useState(0);
  const lastReloadKey = useRef(0);
  useFocusEffect(
    useCallback(() => {
      void reloadKey;
      
      let mounted = true;

      async function loadTeam() {
        setLoading(true);
        setError('');

        try {
          const forceRefresh =
            reloadKey !== lastReloadKey.current;
          lastReloadKey.current = reloadKey;

          const data = await getPublicProfessionals({
            forceRefresh,
          });

          if (!mounted) return;

          setProfessionals(data);

        } catch (err) {
          console.error(err);

          if (!mounted) return;

          setError(
            'Não foi possível carregar nossa equipe.'
          );

        } finally {
          if (mounted) {
            setLoading(false);
          }
        }
      }

      void loadTeam();

      return () => {
        mounted = false;
      };
    }, [reloadKey])
  );

  const categoryMap =
    new Map<string, PublicProfessionalCategory>();

  for (const professional of professionals) {
    for (const service of professional.services) {
      categoryMap.set(
        service.category.id,
        service.category
      );
    }
  }

  const categories = Array.from(
    categoryMap.values()
  ).sort((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR')
  );

  const currentCategory =
    categories.some(
      (category) => category.id === selectedCategory
    )
      ? selectedCategory
      : 'todos';

  const filteredProfessionals =
    currentCategory === 'todos'
      ? professionals
      : professionals.filter((professional) =>
          professional.services.some(
            (service) =>
              service.category.id === currentCategory
          )
        );

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.push('/')}>
          <Text style={styles.logo}>
            BARBER<Text style={styles.gold}>.</Text>
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/servicos')}
        >
          <Text style={styles.headerLink}>
            SERVIÇOS
          </Text>
        </Pressable>
      </View>

     
<OptimizedBackground
  source={{
    uri: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1',
  }}
  style={styles.hero}
  imageStyle={{ opacity: 0.35 }}
  priority="high"
  maxWidth={1800}
  quality={80}
  transition={0}
>

        <View style={styles.heroContent}>
          <Text style={styles.eyebrow}>
            QUEM FAZ ACONTECER
          </Text>

          <Text
            style={[
              styles.heroTitle,
              !isWide && styles.mobileHeroTitle,
            ]}
          >
            Nossa Equipe
          </Text>

          <Text style={styles.heroDescription}>
            Conheça os profissionais responsáveis por
            transformar cada atendimento em uma
            experiência especial.
          </Text>
        </View>
      </OptimizedBackground>

      <View
        style={[
          styles.content,
          !isWide && styles.mobileContent,
        ]}
      >
        <Text style={styles.sectionTitle}>
          Profissionais
        </Text>

        <Text style={styles.sectionDescription}>
          Conheça nossos especialistas e suas áreas
          de atuação.
        </Text>

        {loading ? (
          <View style={styles.messageBox}>
            <ActivityIndicator
              size="large"
              color={GOLD}
            />

            <Text style={styles.messageText}>
              Carregando nossa equipe...
            </Text>
          </View>

        ) : error ? (
          <View style={styles.messageBox}>
            <Text style={styles.messageTitle}>
              Não foi possível carregar
            </Text>

            <Text style={styles.messageText}>
              {error}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={() =>
                setReloadKey((previous) => previous + 1)
              }
            >
              <Text style={styles.retryText}>
                TENTAR NOVAMENTE
              </Text>
            </Pressable>
          </View>

        ) : professionals.length === 0 ? (
          <View style={styles.messageBox}>
            <Text style={styles.messageTitle}>
              Nossa equipe está sendo atualizada
            </Text>

            <Text style={styles.messageText}>
              Em breve você poderá conhecer
              nossos profissionais.
            </Text>
          </View>

        ) : (
          <>
            <View style={styles.filters}>
              <Pressable
                style={[
                  styles.filter,
                  currentCategory === 'todos' &&
                    styles.selectedFilter,
                ]}
                onPress={() =>
                  setSelectedCategory('todos')
                }
              >
                <Text
                  style={[
                    styles.filterText,
                    currentCategory === 'todos' &&
                      styles.selectedFilterText,
                  ]}
                >
                  Todos
                </Text>
              </Pressable>

              {categories.map((category) => (
                <Pressable
                  key={category.id}
                  style={[
                    styles.filter,
                    currentCategory === category.id &&
                      styles.selectedFilter,
                  ]}
                  onPress={() =>
                    setSelectedCategory(category.id)
                  }
                >
                  <Text
                    style={[
                      styles.filterText,
                      currentCategory === category.id &&
                        styles.selectedFilterText,
                    ]}
                  >
                    {category.name}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.results}>
              {filteredProfessionals.length}{' '}
              {filteredProfessionals.length === 1
                ? 'profissional'
                : 'profissionais'}
            </Text>

            <View style={styles.grid}>
              {filteredProfessionals.map(
                (professional) => (
                  <View
                    key={professional.id}
                    style={{
                      width: isWide ? '48%' : '100%',
                    }}
                  >
                    <ProfessionalCard
                      professional={professional}
                    />
                  </View>
                )
              )}
            </View>
          </>
        )}

        <View style={styles.footer}>
          <Text style={styles.logo}>
            BARBER<Text style={styles.gold}>.</Text>
          </Text>

          <Text style={styles.footerText}>
            Excelência em cada detalhe.
          </Text>

          <Pressable
            onPress={() => router.push('/')}
          >
            <Text style={styles.backLink}>
              VOLTAR AO INÍCIO
            </Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },

  header: {
    minHeight: 76,
    paddingHorizontal: 35,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#292929',
  },

  logo: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: 3,
  },

  gold: {
    color: GOLD,
  },

  headerLink: {
    color: GOLD,
    fontSize: 12,
    letterSpacing: 2,
    fontWeight: '700',
  },

  hero: {
    minHeight: 330,
    justifyContent: 'center',
    backgroundColor: '#222222',
  },

  heroContent: {
    paddingHorizontal: 35,
    paddingVertical: 40,
    maxWidth: 750,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 12,
    letterSpacing: 4,
    marginBottom: 15,
  },

  heroTitle: {
    color: '#FFFFFF',
    fontSize: 48,
    fontWeight: '800',
    marginBottom: 15,
  },

  mobileHeroTitle: {
    fontSize: 36,
  },

  heroDescription: {
    color: '#D0D0D0',
    fontSize: 16,
    lineHeight: 26,
    maxWidth: 550,
  },

  content: {
    padding: 35,
    maxWidth: 1200,
    width: '100%',
    alignSelf: 'center',
  },

  mobileContent: {
    padding: 20,
  },

  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
  },

  sectionDescription: {
    color: '#999999',
    fontSize: 15,
    marginTop: 10,
    marginBottom: 30,
  },

  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },

  filter: {
    borderWidth: 1,
    borderColor: '#353535',
    backgroundColor: CARD,
    borderRadius: 5,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },

  selectedFilter: {
    backgroundColor: GOLD,
    borderColor: GOLD,
  },

  filterText: {
    color: MUTED,
    fontSize: 13,
    fontWeight: '600',
  },

  selectedFilterText: {
    color: BACKGROUND,
    fontWeight: '800',
  },

  results: {
    color: MUTED,
    fontSize: 12,
    marginBottom: 18,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 20,
  },

  messageBox: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 8,
    minHeight: 200,
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 15,
  },

  messageTitle: {
    color: LIGHT,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },

  messageText: {
    color: MUTED,
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
  },

  retryButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 4,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },

  retryText: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '700',
  },

  footer: {
    alignItems: 'center',
    paddingVertical: 65,
    marginTop: 45,
    borderTopWidth: 1,
    borderTopColor: '#292929',
  },

  footerText: {
    color: '#888888',
    marginTop: 12,
  },

  backLink: {
    color: GOLD,
    fontSize: 11,
    marginTop: 25,
    letterSpacing: 2,
  },
});
