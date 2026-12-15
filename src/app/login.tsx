import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { useEstablishment } from '@/hooks/use-establishment';
import { getDashboardRoute } from '@/lib/auth-routes';
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import { useAuth } from '@/contexts/auth-context';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const LIGHT = '#F3EFE7';

export default function LoginScreen() {
  const { signIn, signOut, session, profile, loading, profileError } =
    useAuth();
  const { redirect } = useLocalSearchParams<{
    redirect?: string;
  }>();
  const { establishment } = useEstablishment();
  const loginLock = useRef(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin() {
    if (loginLock.current) return;
    setError('');

    if (!email.trim() || !password) {
      setError('Preencha o e-mail e a senha.');
      return;
    }

    loginLock.current = true;
    setSubmitting(true);

    try {
      await signIn(email, password);
      setPassword('');
    } catch (err) {
      const message = err instanceof Error ? err.message.toLowerCase() : '';

      if (message.includes('email not confirmed')) {
        setError('Confirme seu e-mail antes de entrar na conta.');
      } else if (message.includes('invalid login credentials')) {
        setError('E-mail ou senha incorretos.');
      } else if (message.includes('rate limit')) {
        setError('Muitas tentativas. Aguarde alguns minutos.');
      } else if (message.includes('failed to fetch')) {
        setError('Erro de conexão com o servidor.');
      } else {
        setError('Não foi possível entrar na conta. Tente novamente.');
      }
    } finally {
      loginLock.current = false;
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    try {
      await signOut();
      setPassword('');
      setError('');
    } catch {
      setError('Não foi possível sair da conta.');
    }
  }
  
  if (!loading && session && profile) {
    if (profile.role === 'client' && redirect === 'agendamento') {
      return <Redirect href="/agendamento" />;
    }

    return <Redirect href={getDashboardRoute(profile.role)} />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.push('/')}>
          <Text style={styles.logo}>
            {establishment.business_name}<Text style={styles.gold}>.</Text>
          </Text>
        </Pressable>

        <Pressable onPress={() => router.push('/')}>
          <Text style={styles.link}>VOLTAR AO INÍCIO</Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.eyebrow}>ÁREA EXCLUSIVA</Text>

          {loading ? (
            <ActivityIndicator size="large" color={GOLD} />
          ) : session ? (
            <>
              <Text style={styles.title}>
                {profile
                  ? `Olá, ${profile.full_name || 'usuário'}!`
                  : 'Sessão iniciada'}
              </Text>

              <Text style={styles.description}>
                {profile
                  ? `Tipo de acesso: ${profile.role}`
                  : profileError ? 'Não foi possível carregar seu perfil.' : 'Perfil indisponível.'}
              </Text>

              {error ? (
                <Text style={styles.error}>{error}</Text>
              ) : null}

              <Pressable
                style={styles.button}
                onPress={handleLogout}
              >
                <Text style={styles.buttonText}>
                  SAIR DA CONTA
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.title}>
                Bem-vindo de volta.
              </Text>

              <Text style={styles.description}>
                Entre na sua conta para continuar.
              </Text>

              <Text style={styles.label}>E-mail</Text>

              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="Seu endereço de e-mail"
                placeholderTextColor="#777777"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                autoComplete="email"
                editable={!submitting}
              />

              <Text style={styles.label}>Senha</Text>

              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Sua senha"
                  placeholderTextColor="#777777"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="current-password"
                  autoCorrect={false}
                  editable={!submitting}
                />

                <Pressable
                  disabled={submitting}
                  onPress={() => setShowPassword((value) => !value)}
                >
                  <Text style={styles.link}>
                    {showPassword ? 'Ocultar' : 'Mostrar'}
                  </Text>
                </Pressable>
              </View>

              <Pressable
                disabled={submitting}
                onPress={() => router.push('./recuperar-senha')}
                style={{ marginTop: 15, alignSelf: 'flex-end' }}
              >
                <Text style={styles.link}>
                  Esqueci minha senha
                </Text>
              </Pressable>

              {error ? (
                <Text style={styles.error}>{error}</Text>
              ) : null}

              <Pressable
                style={[
                  styles.button,
                  submitting && styles.disabled,
                ]}
                disabled={submitting}
                onPress={handleLogin}
              >
                {submitting ? (
                  <ActivityIndicator color={DARK} />
                ) : (
                  <Text style={styles.buttonText}>
                    ENTRAR NA CONTA
                  </Text>
                )}
              </Pressable>

              <View style={styles.register}>
                <Text style={styles.description}>
                  Ainda não tem uma conta?
                </Text>

                <Pressable
                  disabled={submitting}
                  onPress={() => router.push('/cadastro')}
                >
                  <Text style={styles.link}>Cadastre-se</Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </View>

      <Text style={styles.footer}>
        {establishment.business_name} — Excelência em cada detalhe.
      </Text>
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
  link: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    paddingVertical: 60,
  },
  card: {
    width: '100%',
    maxWidth: 450,
    padding: 28,
    backgroundColor: '#171717',
    borderWidth: 1,
    borderColor: '#303030',
    borderRadius: 10,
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
    fontSize: 30,
    fontWeight: '800',
    marginBottom: 12,
  },
  description: {
    color: '#AAAAAA',
    fontSize: 14,
    lineHeight: 22,
  },
  label: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 24,
    marginBottom: 9,
  },
  input: {
    color: LIGHT,
    backgroundColor: '#101010',
    borderWidth: 1,
    borderColor: '#353535',
    borderRadius: 5,
    padding: 15,
    fontSize: 15,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#101010',
    borderWidth: 1,
    borderColor: '#353535',
    borderRadius: 5,
    paddingRight: 15,
  },
  passwordInput: {
    flex: 1,
    color: LIGHT,
    padding: 15,
    fontSize: 15,
  },
  button: {
    backgroundColor: GOLD,
    padding: 17,
    borderRadius: 5,
    alignItems: 'center',
    marginTop: 28,
  },
  buttonText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  disabled: {
    opacity: 0.5,
  },
  error: {
    color: '#F87171',
    fontSize: 13,
    marginTop: 15,
  },
  register: {
    alignItems: 'center',
    gap: 6,
    marginTop: 25,
  },
  footer: {
    color: '#888888',
    textAlign: 'center',
    fontSize: 12,
    padding: 25,
  },
});
