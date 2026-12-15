
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { supabase } from '@/lib/supabase';
import { useEstablishment } from '@/hooks/use-establishment';

import {
  getPasswordRequirements,
  isValidPassword,
} from '@/utils/password-validation';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';

export default function RedefinirSenhaScreen() {
  const { establishment } = useEstablishment();

  const { token_hash } = useLocalSearchParams<{
    token_hash?: string;
  }>();

  const token =
    typeof token_hash === 'string'
      ? token_hash
      : '';

  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [error, setError] = useState('');

  const lock = useRef(false);

  const requirements = getPasswordRequirements(password);

  const matches =
    password.length > 0 &&
    password === confirmation;

  const valid =
    isValidPassword(password) && matches;

  const checks = [
    {
      label: 'Pelo menos 8 caracteres',
      valid: requirements.minLength,
    },
    {
      label: 'Uma letra maiúscula',
      valid: requirements.uppercase,
    },
    {
      label: 'Uma letra minúscula',
      valid: requirements.lowercase,
    },
    {
      label: 'Pelo menos um número',
      valid: requirements.number,
    },
    {
      label: 'As senhas coincidem',
      valid: matches,
    },
  ];

  async function handleReset() {
    if (
      lock.current ||
      completed ||
      invalid ||
      !token ||
      !valid
    ) return;

    lock.current = true;
    setSaving(true);
    setError('');

    let verified = false;

    try {
      const { data, error: verifyError } =
        await supabase.auth.verifyOtp({
          token_hash: token,
          type: 'recovery',
        });

      if (
        verifyError ||
        !data.session ||
        !data.user
      ) {
        setInvalid(true);
        setError(
          'O link é inválido ou expirou. Solicite um novo link.'
        );
        return;
      }

      verified = true;

      const { data: current } =
        await supabase.auth.getSession();

      if (
        current.session?.user.id !== data.user.id
      ) {
        throw new Error('Sessão incompatível.');
      }

      const { error: updateError } =
        await supabase.auth.updateUser({
          password,
        });

      if (updateError) throw updateError;

      setPassword('');
      setConfirmation('');
      setCompleted(true);

      const { error: logoutError } =
        await supabase.auth.signOut({
          scope: 'global',
        });

      if (logoutError) {
        setError(
          'Senha alterada, mas não foi possível encerrar todas as sessões. Tente sair novamente.'
        );
      }
    } catch {
      if (verified) {
        await supabase.auth.signOut({
          scope: 'local',
        });
      }

      setInvalid(true);

      setError(
        'Não foi possível redefinir sua senha. Solicite um novo link de recuperação.'
      );
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }

  async function handleLogin() {
    if (saving || lock.current) return;

    lock.current = true;
    setSaving(true);
    setError('');

    try {
      const { error: logoutError } =
        await supabase.auth.signOut({
          scope: 'global',
        });

      if (logoutError) throw logoutError;

      router.replace('/login');
    } catch {
      setError(
        'Não foi possível encerrar a sessão. Tente novamente.'
      );
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.logo}>
        {establishment.business_name}
      </Text>

      <View style={styles.card}>
        <Text style={styles.eyebrow}>
          SEGURANÇA DA CONTA
        </Text>

        {completed ? (
          <>
            <Text style={styles.successIcon}>✓</Text>

            <Text style={styles.title}>
              Senha redefinida!
            </Text>

            <Text style={styles.description}>
              Sua senha foi alterada com sucesso.
              Entre novamente na sua conta.
            </Text>

            <Pressable
              style={styles.button}
              disabled={saving}
              onPress={handleLogin}
            >
              <Text style={styles.buttonText}>
                IR PARA O LOGIN
              </Text>
            </Pressable>
          </>
        ) : invalid || !token ? (
          <>
            <Text style={styles.title}>
              Link indisponível
            </Text>

            <Text style={styles.description}>
              Solicite um novo link para recuperar
              o acesso à sua conta.
            </Text>

            <Pressable
              style={styles.button}
              onPress={() =>
                router.replace('./recuperar-senha')
              }
            >
              <Text style={styles.buttonText}>
                SOLICITAR NOVO LINK
              </Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.title}>
              Redefina sua senha.
            </Text>

            <Text style={styles.description}>
              Escolha uma nova senha para acessar
              sua conta.
            </Text>

            <Text style={styles.label}>Nova senha</Text>

            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Digite sua nova senha"
              placeholderTextColor="#777777"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              editable={!saving}
            />

            <Text style={styles.label}>
              Confirmar senha
            </Text>

            <TextInput
              style={styles.input}
              value={confirmation}
              onChangeText={setConfirmation}
              placeholder="Repita sua senha"
              placeholderTextColor="#777777"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              editable={!saving}
            />

            <Pressable
              onPress={() =>
                setShowPassword((value) => !value)
              }
            >
              <Text style={styles.link}>
                {showPassword
                  ? 'Ocultar senhas'
                  : 'Mostrar senhas'}
              </Text>
            </Pressable>

            <View style={styles.requirements}>
              <Text style={styles.eyebrow}>
                REQUISITOS DA SENHA
              </Text>

              {checks.map((check) => (
                <Text
                  key={check.label}
                  style={[
                    styles.requirement,
                    check.valid &&
                      styles.requirementValid,
                  ]}
                >
                  {check.valid ? '✓' : '○'} {check.label}
                </Text>
              ))}
            </View>

            <Pressable
              style={[
                styles.button,
                (!valid || saving) && styles.disabled,
              ]}
              disabled={!valid || saving}
              onPress={handleReset}
            >
              {saving ? (
                <ActivityIndicator color={DARK} />
              ) : (
                <Text style={styles.buttonText}>
                  REDEFINIR SENHA
                </Text>
              )}
            </Pressable>
          </>
        )}

        {error ? (
          <Text style={styles.error}>{error}</Text>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 28,
  },
  logo: {
    color: '#F3EFE7',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 3,
    textAlign: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#171717',
    borderWidth: 1,
    borderColor: '#353535',
    borderRadius: 10,
    padding: 26,
    gap: 14,
  },
  eyebrow: {
    color: GOLD,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
  },
  title: {
    color: '#F3EFE7',
    fontSize: 28,
    fontWeight: '800',
  },
  description: {
    color: '#AAAAAA',
    fontSize: 14,
    lineHeight: 22,
  },
  label: {
    color: '#F3EFE7',
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    color: '#F3EFE7',
    backgroundColor: '#101010',
    borderWidth: 1,
    borderColor: '#353535',
    borderRadius: 5,
    padding: 14,
    fontSize: 15,
  },
  requirements: {
    backgroundColor: '#101010',
    padding: 14,
    borderRadius: 6,
    gap: 8,
  },
  requirement: {
    color: '#AAAAAA',
    fontSize: 12,
  },
  requirementValid: {
    color: '#86EFAC',
  },
  button: {
    backgroundColor: GOLD,
    padding: 16,
    borderRadius: 5,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: DARK,
    fontWeight: '800',
    fontSize: 12,
  },
  disabled: {
    opacity: 0.4,
  },
  link: {
    color: GOLD,
    fontSize: 12,
    textAlign: 'right',
  },
  error: {
    color: '#F87171',
    fontSize: 13,
    lineHeight: 20,
  },
  successIcon: {
    color: '#86EFAC',
    fontSize: 48,
    textAlign: 'center',
  },
});