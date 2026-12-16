import { useRef, useState } from 'react';
import { router } from 'expo-router';
import type { Href } from 'expo-router';

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAuth } from '@/contexts/auth-context';

import {
  BARBER_COLORS as COLORS,
  LAYOUT,
  RADIUS,
} from '@/constants/barber-theme';

import {
  useResponsive,
} from '@/hooks/use-responsive';

interface DashboardProps {
  title: string;
  description: string;
  items: string[];
  routes?: Record<string, Href>;
}

export default function DashboardShell({
  title,
  description,
  items,
  routes = {},
}: DashboardProps) {

  const { profile, signOut } = useAuth();

  const responsive = useResponsive();

  const [error, setError] = useState('');

  const [submitting, setSubmitting] =
    useState(false);

  const logoutLock = useRef(false);

  async function handleLogout() {

    if (logoutLock.current) return;

    logoutLock.current = true;

    setSubmitting(true);
    setError('');

    try {

      await signOut();

      router.replace('/login');

    } catch {

      setError('Não foi possível sair da conta.');

    } finally {

      logoutLock.current = false;

      setSubmitting(false);

    }

  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >

      <View style={styles.header}>

        <View style={[
          styles.headerContent,
          {
            paddingHorizontal:
              responsive.horizontalPadding,
          },
        ]}>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ir para o início do site"
            style={styles.headerAction}
            onPress={() => router.push('/')}
          >

            <Text style={[
              styles.logo,
              {
                fontSize:
                  responsive.isMobile ? 22 : 25,
              },
            ]}>
              BARBER<Text style={styles.gold}>.</Text>
            </Text>

          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sair da conta"
            accessibilityState={{
              disabled: submitting,
              busy: submitting,
            }}
            disabled={submitting}
            onPress={handleLogout}
            style={({ pressed }) => [
              styles.headerAction,
              pressed && styles.pressed,
              submitting && styles.disabled,
            ]}
          >

            {submitting ? (

              <ActivityIndicator
                color={COLORS.gold}
              />

            ) : (

              <Text style={styles.logout}>
                SAIR DA CONTA
              </Text>

            )}

          </Pressable>

        </View>

      </View>

      <View style={[
        styles.content,
        {
          paddingHorizontal:
            responsive.horizontalPadding,

          paddingVertical:
            responsive.isMobile ? 28 : 48,
        },
      ]}>

        <Text style={styles.eyebrow}>
          {title.toUpperCase()}
        </Text>

        <Text
          accessibilityRole="header"
          style={[
            styles.title,
            {
              fontSize: responsive.titleSize,
            },
          ]}
        >
          Olá, {profile?.full_name || 'usuário'}!
        </Text>

        <Text style={styles.description}>
          {description}
        </Text>

        {!!error && (

          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={styles.error}
          >
            {error}
          </Text>

        )}

        <View style={[
          styles.grid,
          { gap: responsive.gap },
        ]}>

          {items.map(item => {

            const route = routes[item];

            return (

              <Pressable
                key={item}
                accessibilityRole="button"
                accessibilityLabel={item}
                accessibilityHint={
                  route
                    ? 'Abre o módulo selecionado'
                    : 'Módulo indisponível'
                }
                accessibilityState={{
                  disabled: !route,
                }}
                disabled={!route}
                onPress={() => {
                  if (route) router.push(route);
                }}
                style={({ pressed }) => [
                  styles.card,
                  {
                    width: responsive.cardWidth,

                    padding:
                      responsive.isMobile
                        ? 18
                        : 24,

                    minHeight:
                      responsive.isMobile
                        ? 105
                        : 130,
                  },

                  route && styles.availableCard,

                  !route && styles.disabled,

                  pressed && styles.pressed,
                ]}
              >

                <Text style={styles.cardTitle}>
                  {item}
                </Text>

                <Text style={[
                  styles.cardDescription,
                  route && styles.gold,
                ]}>

                  {route
                    ? 'Acessar módulo →'
                    : 'Em desenvolvimento'}

                </Text>

              </Pressable>

            );

          })}

        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar ao site"
          onPress={() => router.push('/')}
          style={({ pressed }) => [
            styles.homeButton,

            responsive.isMobile && {
              alignSelf: 'stretch',
            },

            pressed && styles.pressed,
          ]}
        >

          <Text style={styles.homeButtonText}>
            VOLTAR AO SITE
          </Text>

        </Pressable>

      </View>

    </ScrollView>
  );

}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: COLORS.dark,
  },

  scrollContent: {
    flexGrow: 1,
  },

  header: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  headerContent: {
    width: '100%',
    maxWidth: LAYOUT.maxContentWidth + 64,
    alignSelf: 'center',
    minHeight: 76,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },

  headerAction: {
    minHeight: LAYOUT.minTouchSize,
    minWidth: LAYOUT.minTouchSize,
    justifyContent: 'center',
  },

  logo: {
    color: COLORS.light,
    fontWeight: '900',
    letterSpacing: 3,
  },

  gold: {
    color: COLORS.gold,
  },

  logout: {
    color: COLORS.gold,
    fontSize: 12,
    fontWeight: '700',
  },

  content: {
    width: '100%',
    maxWidth: LAYOUT.maxContentWidth + 64,
    alignSelf: 'center',
  },

  eyebrow: {
    color: COLORS.gold,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
    marginBottom: 15,
  },

  title: {
    color: COLORS.light,
    fontWeight: '800',
    marginBottom: 12,
  },

  description: {
    color: COLORS.muted,
    fontSize: 15,
    lineHeight: 23,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 28,
  },

  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
  },

  availableCard: {
    borderColor: COLORS.gold,
  },

  cardTitle: {
    color: COLORS.light,
    fontSize: 18,
    fontWeight: '700',
  },

  cardDescription: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
  },

  homeButton: {
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: LAYOUT.minTouchSize,
    borderWidth: 1,
    borderColor: COLORS.gold,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: RADIUS.sm,
    marginTop: 28,
  },

  homeButtonText: {
    color: COLORS.gold,
    fontWeight: '700',
    fontSize: 12,
    textAlign: 'center',
  },

  pressed: {
    opacity: 0.75,
  },

  disabled: {
    opacity: 0.5,
  },

  error: {
    color: COLORS.red,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 15,
  },

});