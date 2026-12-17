
import { useState } from 'react';
import { router } from 'expo-router';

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

export default function CadastroScreen() {
  const { signUp, session, loading } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  function formatPhone(value: string) {
    const numbers = value.replace(/\D/g, '').slice(0, 11);

    if (numbers.length <= 2) {
      return numbers;
    }

    const ddd = numbers.slice(0, 2);
    const remaining = numbers.slice(2);
    const firstLength = numbers.length === 11 ? 5 : 4;

    if (remaining.length <= firstLength) {
      return `(${ddd}) ${remaining}`;
    }

    return `(${ddd}) ${remaining.slice(
      0,
      firstLength
    )}-${remaining.slice(firstLength)}`;
  }

  async function handleRegister() {
    if (submitting) return;

    setError('');

    if (
      !fullName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !password ||
      !confirmPassword
    ) {
      setError('Preencha todos os campos.');
      return;
    }

    if (fullName.trim().length < 3) {
      setError('Informe um nome válido.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email.trim())) {
      setError('Informe um e-mail válido.');
      return;
    }

    const phoneNumbers = phone.replace(/\D/g, '');

    if (
      phoneNumbers.length !== 10 &&
      phoneNumbers.length !== 11
    ) {
      setError('Informe um telefone válido com DDD.');
      return;
    }

    if (password.length < 8) {
      setError('A senha deve possuir pelo menos 8 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    setSubmitting(true);

    try {
      const hasSession = await signUp(
        fullName.trim(),
        email.trim(),
        phoneNumbers,
        password
      );

      setPassword('');
      setConfirmPassword('');

      if (hasSession) {
        router.replace('/login');
      } else {
        setSuccess(true);
      }
    } catch (err) {
      if (err instanceof Error) {
        if (err.message.includes('already registered')) {
          setError('Não foi possível cadastrar este e-mail.');
        } else if (err.message.includes('rate limit')) {
          setError(
            'Muitas tentativas. Aguarde antes de tentar novamente.'
          );
        } else {
          setError(
            'Não foi possível criar a conta. Tente novamente.'
          );
        }
      } else {
        setError('Ocorreu um erro durante o cadastro.');
      }
    } finally {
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
        <Pressable onPress={() => router.push('/')}>
          <Text style={styles.logo}>
            BARBER<Text style={styles.gold}>.</Text>
          </Text>
        </Pressable>

        <Pressable onPress={() => router.push('/')}>
          <Text style={styles.link}>VOLTAR AO INÍCIO</Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.eyebrow}>
            FAÇA PARTE DO BARBER
          </Text>

          {loading ? (
            <ActivityIndicator size="large" color={GOLD} />
          ) : session ? (
            <>
              <Text style={styles.title}>
                Você já está conectado.
              </Text>

              <Text style={styles.description}>
                Acesse sua conta para continuar.
              </Text>

              <Pressable
                style={styles.button}
                onPress={() => router.replace('/login')}
              >
                <Text style={styles.buttonText}>
                  ACESSAR MINHA CONTA
                </Text>
              </Pressable>
            </>
          ) : success ? (
            <>
              <Text style={styles.title}>
                Verifique seu e-mail.
              </Text>

              <Text style={styles.success}>
                Solicitação de cadastro realizada!
              </Text>

              <Text style={styles.description}>
                Se o endereço estiver disponível para cadastro,
                você receberá um e-mail de confirmação.
                Confirme sua conta antes de realizar o login.
              </Text>

              <Pressable
                style={styles.button}
                onPress={() => router.replace('/login')}
              >
                <Text style={styles.buttonText}>
                  IR PARA O LOGIN
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.title}>
                Crie sua conta.
              </Text>

              <Text style={styles.description}>
                Uma experiência exclusiva começa aqui.
              </Text>

              <Text style={styles.label}>Nome completo</Text>

              <TextInput
                style={styles.input}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Digite seu nome completo"
                placeholderTextColor="#777777"
                autoCapitalize="words"
                autoComplete="name"
                editable={!submitting}
                maxLength={120}
              />

              <Text style={styles.label}>E-mail</Text>

              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="Seu endereço de e-mail"
                placeholderTextColor="#777777"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                editable={!submitting}
              />

              <Text style={styles.label}>Telefone</Text>

              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={(value) =>
                  setPhone(formatPhone(value))
                }
                placeholder="(00) 00000-0000"
                placeholderTextColor="#777777"
                keyboardType="phone-pad"
                autoComplete="tel"
                editable={!submitting}
                maxLength={15}
              />

              <Text style={styles.label}>Senha</Text>

              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Crie uma senha"
                  placeholderTextColor="#777777"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  editable={!submitting}
                />

                <Pressable
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Text style={styles.link}>
                    {showPassword ? 'Ocultar' : 'Mostrar'}
                  </Text>
                </Pressable>
              </View>

              <Text style={styles.hint}>
                Utilize pelo menos 8 caracteres.
              </Text>

              <Text style={styles.label}>Confirmar senha</Text>

              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Repita sua senha"
                  placeholderTextColor="#777777"
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  editable={!submitting}
                />

                <Pressable
                  onPress={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                >
                  <Text style={styles.link}>
                    {showConfirmPassword ? 'Ocultar' : 'Mostrar'}
                  </Text>
                </Pressable>
              </View>

              {error ? (
                <Text style={styles.error}>{error}</Text>
              ) : null}

              <View style={styles.privacyNotice}>
                <Text style={styles.privacyText}>
                  Seus dados pessoais serão tratados para a
                  criação da conta, realização de agendamentos
                  e prestação dos serviços.
                </Text>

                <Pressable
                  accessibilityRole="link"
                  disabled={submitting}
                  style={styles.privacyButton}
                  onPress={() => router.push('./privacidade')}
                >
                  <Text style={styles.privacyLink}>
                    Consulte nossa Política de Privacidade.
                  </Text>
                </Pressable>
              </View>

              <Pressable
                style={[
                  styles.button,
                  submitting && styles.disabled,
                ]}
                disabled={submitting}
                onPress={handleRegister}
              >
                {submitting ? (
                  <ActivityIndicator color={DARK} />
                ) : (
                  <Text style={styles.buttonText}>
                    CRIAR MINHA CONTA
                  </Text>
                )}
              </Pressable>

              <View style={styles.login}>
                <Text style={styles.description}>
                  Já possui uma conta?
                </Text>

                <Pressable
                  onPress={() => router.replace('/login')}
                >
                  <Text style={styles.link}>Entrar</Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </View>

      <Text style={styles.footer}>
        BARBER. — Excelência em cada detalhe.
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
    paddingVertical: 50,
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
    marginTop: 20,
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

  hint: {
    color: '#888888',
    fontSize: 12,
    marginTop: 8,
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
    lineHeight: 20,
  },

  success: {
    color: '#4ADE80',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 15,
  },

  login: {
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

privacyNotice: {
  marginTop: 24,
  padding: 14,
  backgroundColor: '#101010',
  borderWidth: 1,
  borderColor: '#353535',
  borderRadius: 5,
},

privacyText: {
  color: '#AAAAAA',
  fontSize: 12,
  lineHeight: 20,
},

privacyButton: {
  minHeight: 48,
  justifyContent: 'center',
},

privacyLink: {
  color: GOLD,
  fontSize: 12,
  fontWeight: '600',
  lineHeight: 20,
  textDecorationLine: 'underline',
},
});
