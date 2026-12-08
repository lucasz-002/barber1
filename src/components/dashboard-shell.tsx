import { useState } from 'react';
import { router } from 'expo-router';
import type { Href } from 'expo-router';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAuth } from '@/contexts/auth-context';

interface DashboardProps {
  title: string;
  description: string;
  items: string[];
  routes?: Record<string, Href>;
}

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const LIGHT = '#F3EFE7';

export default function DashboardShell({
  title,
  description,
  items,
  routes = {},
}: DashboardProps) {
  const { profile, signOut } = useAuth();

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleLogout() {
    setSubmitting(true);
    setError('');

    try {
      await signOut();
      router.replace('/login');
    } catch {
      setError('Não foi possível sair da conta.');
    } finally {
      setSubmitting(false);
    }
  }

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

        <Pressable
          onPress={handleLogout}
          disabled={submitting}
        >
          <Text style={styles.logout}>
            {submitting
              ? 'SAINDO...'
              : 'SAIR DA CONTA'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <Text style={styles.eyebrow}>
          {title.toUpperCase()}
        </Text>

        <Text style={styles.title}>
          Olá, {profile?.full_name || 'usuário'}!
        </Text>

        <Text style={styles.description}>
          {description}
        </Text>

        {error ? (
          <Text style={styles.error}>{error}</Text>
        ) : null}

        <View style={styles.grid}>
  {items.map((item) => {
    const route = routes[item];

    return (
      <Pressable
        key={item}
        disabled={!route}
        onPress={() => {
          if (route) router.push(route);
        }}
        style={({ pressed }) => [
          styles.card,
          route && { borderColor: GOLD },
          pressed && { opacity: 0.8 },
        ]}
      >
        <Text style={styles.cardTitle}>
          {item}
        </Text>

        <Text
          style={[
            styles.cardDescription,
            route && { color: GOLD },
          ]}
        >
          {route
            ? 'Acessar módulo →'
            : 'Em desenvolvimento'}
        </Text>
      </Pressable>
    );
  })}
</View>

        <Pressable
          style={styles.homeButton}
          onPress={() => router.push('/')}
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
    backgroundColor: DARK,
  },

  scrollContent: {
    flexGrow: 1,
  },

  header: {
    minHeight: 76,
    paddingHorizontal: 25,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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

  logout: {
    color: GOLD,
    fontSize: 12,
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
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 3,
    marginBottom: 15,
  },

  title: {
    color: LIGHT,
    fontSize: 34,
    fontWeight: '800',
    marginBottom: 12,
  },

  description: {
    color: '#AAAAAA',
    fontSize: 15,
    lineHeight: 23,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginTop: 35,
  },

  card: {
    flexGrow: 1,
    flexBasis: 240,
    minHeight: 130,
    backgroundColor: '#171717',
    borderWidth: 1,
    borderColor: '#303030',
    borderRadius: 8,
    padding: 24,
    justifyContent: 'center',
  },

  cardTitle: {
    color: LIGHT,
    fontSize: 19,
    fontWeight: '700',
  },

  cardDescription: {
    color: '#888888',
    fontSize: 13,
    marginTop: 10,
  },

  homeButton: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: GOLD,
    padding: 15,
    borderRadius: 5,
    marginTop: 35,
  },

  homeButtonText: {
    color: GOLD,
    fontWeight: '700',
    fontSize: 12,
  },

  error: {
    color: '#F87171',
    marginTop: 15,
  },
});
