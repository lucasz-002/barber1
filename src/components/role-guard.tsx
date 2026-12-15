import { Redirect, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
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
import { supabase } from '@/lib/supabase';
import type { UserRole } from '@/types/auth';

interface RoleGuardProps {
  role: UserRole;
  children: ReactNode;
}

type AccessStatus =
  | 'checking'
  | 'allowed'
  | 'denied'
  | 'error';

export default function RoleGuard({
  role,
  children,
}: RoleGuardProps) {
  const {
    session,
    profile,
    loading,
    signOut,
    refreshProfile,
  } = useAuth();

  const [access, setAccess] =
    useState<AccessStatus>('checking');

  const [verifiedUser, setVerifiedUser] =
    useState<string | null>(null);

  const [actionError, setActionError] = useState('');
  const [reload, setReload] = useState(0);

  const userId = session?.user.id;
  const profileRole = profile?.role;

  useFocusEffect(
    useCallback(() => {
      void reload;

      let active = true;

      async function checkAccess() {
        if (
          loading ||
          !userId ||
          profileRole !== role ||
          role !== 'professional'
        ) return;

        setAccess('checking');
        setVerifiedUser(null);

        try {
          const { data, error } = await supabase.rpc(
            'get_current_professional_id'
          );

          if (!active) return;
          if (error) throw error;

          setVerifiedUser(userId ?? null);
          setAccess(data ? 'allowed' : 'denied');
        } catch {
          if (active) setAccess('error');
        }
      }

      void checkAccess();

      return () => {
        active = false;
      };
    }, [loading, userId, profileRole, role, reload])
  );

  async function handleLogout() {
    setActionError('');

    try {
      await signOut();
    } catch {
      setActionError('Não foi possível sair da conta.');
    }
  }

  function renderLoading() {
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

  function renderBlocked(
    title: string,
    message: string,
    onRetry?: () => void
  ) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.text}>{message}</Text>

        {onRetry && (
          <Pressable
            style={styles.button}
            onPress={onRetry}
          >
            <Text style={styles.buttonText}>
              TENTAR NOVAMENTE
            </Text>
          </Pressable>
        )}

        <Pressable
          style={styles.button}
          onPress={handleLogout}
        >
          <Text style={styles.buttonText}>
            SAIR DA CONTA
          </Text>
        </Pressable>

        {actionError ? (
          <Text style={styles.error}>
            {actionError}
          </Text>
        ) : null}
      </View>
    );
  }

  if (loading) return renderLoading();

  if (!session) {
    return <Redirect href="/login" />;
  }

  if (!profile) {
    return renderBlocked(
      'Perfil indisponível',
      'Não foi possível verificar suas permissões.',
      () => void refreshProfile()
    );
  }

  if (profile.role !== role) {
    return (
      <Redirect
        href={getDashboardRoute(profile.role)}
      />
    );
  }

  if (role === 'professional') {
    if (access === 'error') {
      return renderBlocked(
        'Erro de verificação',
        'Não foi possível verificar seu acesso profissional.',
        () => setReload((value) => value + 1)
      );
    }

    if (
      access === 'checking' ||
      verifiedUser !== userId
    ) {
      return renderLoading();
    }

    if (access === 'denied') {
      return renderBlocked(
        'Acesso indisponível',
        'Seu acesso profissional está desativado ou não está vinculado. Entre em contato com o administrador.',
        () => setReload((value) => value + 1)
      );
    }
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
    textAlign: 'center',
  },
  text: {
    color: '#AAAAAA',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 450,
  },
  button: {
    backgroundColor: '#C8A45D',
    padding: 15,
    borderRadius: 5,
    marginTop: 10,
  },
  buttonText: {
    color: '#0B0B0B',
    fontWeight: '800',
  },
  error: {
    color: '#F87171',
    textAlign: 'center',
  },
});