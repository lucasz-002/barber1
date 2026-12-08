
import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAuth } from '@/contexts/auth-context';
import { getDashboardRoute } from '@/lib/auth-routes';
import type { UserRole } from '@/types/auth';

interface RoleGuardProps {
  role: UserRole;
  children: ReactNode;
}

export default function RoleGuard({
  role,
  children,
}: RoleGuardProps) {
  const {
    session,
    profile,
    loading,
    signOut,
  } = useAuth();

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator
          size="large"
          color="#C8A45D"
        />

        <Text style={styles.text}>
          Verificando acesso...
        </Text>
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  if (!profile) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>
          Perfil indisponível
        </Text>

        <Text style={styles.text}>
          Não foi possível verificar suas permissões.
        </Text>

        <Pressable
          style={styles.button}
          onPress={async () => {
            try {
              await signOut();
            } catch {
              console.error('Não foi possível sair.');
            }
          }}
        >
          <Text style={styles.buttonText}>
            SAIR DA CONTA
          </Text>
        </Pressable>
      </View>
    );
  }

  if (profile.role !== role) {
    return (
      <Redirect
        href={getDashboardRoute(profile.role)}
      />
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0B0B',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
    gap: 15,
  },

  title: {
    color: '#F3EFE7',
    fontSize: 24,
    fontWeight: '800',
  },

  text: {
    color: '#AAAAAA',
    fontSize: 14,
    textAlign: 'center',
  },

  button: {
    backgroundColor: '#C8A45D',
    padding: 15,
    borderRadius: 5,
    marginTop: 15,
  },

  buttonText: {
    color: '#0B0B0B',
    fontWeight: '800',
  },
});
