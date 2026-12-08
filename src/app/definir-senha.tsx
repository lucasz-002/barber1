
import { router } from 'expo-router';
import { useState } from 'react';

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
import { useAuth } from '@/contexts/auth-context';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

function Requirement({
    valid,
    label,
  }: {
    valid: boolean;
    label: string;
  }) {
    return (
      <Text
        style={[
          styles.requirement,
          valid && styles.requirementValid,
        ]}
      >
        {valid ? '✓' : '○'} {label}
      </Text>
    );
  }

export default function DefinirSenhaScreen() {
  const { session, profile, loading, signOut } =
    useAuth();

  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] =
    useState('');

  const [showPassword, setShowPassword] =
    useState(false);

  const [saving, setSaving] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState('');

  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);

  const passwordsMatch =
    password.length > 0 &&
    password === confirmation;

  const validPassword =
    hasMinLength &&
    hasUppercase &&
    hasLowercase &&
    hasNumber &&
    passwordsMatch;

  async function handleSave() {
    if (saving || completed) return;

    setError('');

    if (!session || profile?.role !== 'professional') {
      setError('Acesso profissional indisponível.');
      return;
    }

    if (!validPassword) {
      setError(
        'Verifique os requisitos da senha.'
      );
      return;
    }

    setSaving(true);

    try {
      const { error: updateError } =
        await supabase.auth.updateUser({
          password,
        });

      if (updateError) throw updateError;

      setPassword('');
      setConfirmation('');
      setCompleted(true);

    } catch (err) {
      console.error(err);

      setError(
        'Não foi possível definir sua senha. ' +
        'Verifique se o convite ainda é válido.'
      );

    } finally {
      setSaving(false);
    }
  }

  async function handleLogin() {
    if (saving) return;

    setSaving(true);
    setError('');

    try {
      await signOut();
      router.replace('/login');

    } catch {
      setError(
        'Não foi possível encerrar a sessão. ' +
        'Tente novamente.'
      );

    } finally {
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
        BARBER<Text style={styles.gold}>.</Text>
      </Text>

      <View style={styles.card}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator
              size="large"
              color={GOLD}
            />

            <Text style={styles.description}>
              Validando seu acesso...
            </Text>
          </View>

        ) : completed ? (
          <View style={styles.center}>
            <Text style={styles.successIcon}>
              ✓
            </Text>

            <Text style={styles.title}>
              Senha definida!
            </Text>

            <Text style={styles.description}>
              Sua senha foi configurada com sucesso.
              Agora você pode acessar sua conta.
            </Text>

            <Pressable
              style={styles.button}
              disabled={saving}
              onPress={() => void handleLogin()}
            >
              <Text style={styles.buttonText}>
                IR PARA O LOGIN
              </Text>
            </Pressable>
          </View>

        ) : !session ||
          profile?.role !== 'professional' ? (
          <View style={styles.center}>
            <Text style={styles.eyebrow}>
              ACESSO PROFISSIONAL
            </Text>

            <Text style={styles.title}>
              Acesso indisponível
            </Text>

            <Text style={styles.description}>
              Seu convite pode estar inválido,
              expirado ou ainda não vinculado.
              Entre em contato com o administrador.
            </Text>

            <Pressable
              style={styles.button}
              disabled={saving}
              onPress={() => void handleLogin()}
            >
              <Text style={styles.buttonText}>
                VOLTAR AO LOGIN
              </Text>
            </Pressable>
          </View>

        ) : (
          <>
            <Text style={styles.eyebrow}>
              ACESSO PROFISSIONAL
            </Text>

            <Text style={styles.title}>
              Defina sua senha
            </Text>

            <Text style={styles.description}>
              Bem-vindo à equipe BARBER.
              Configure sua senha para acessar
              sua área profissional.
            </Text>

            <View style={styles.accountBox}>
              <Text style={styles.accountLabel}>
                SUA CONTA
              </Text>

              <Text style={styles.accountName}>
                {profile.full_name}
              </Text>

              <Text style={styles.accountEmail}>
                {session.user.email}
              </Text>
            </View>

            <Text style={styles.label}>
              Nova senha
            </Text>

            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Digite sua senha"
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
                setShowPassword((previous) => !previous)
              }
            >
              <Text style={styles.showPassword}>
                {showPassword
                  ? 'Ocultar senhas'
                  : 'Mostrar senhas'}
              </Text>
            </Pressable>

            <View style={styles.requirements}>
              <Text style={styles.requirementsTitle}>
                REQUISITOS DA SENHA
              </Text>

              <Requirement
                valid={hasMinLength}
                label="Pelo menos 8 caracteres"
              />

              <Requirement
                valid={hasUppercase}
                label="Uma letra maiúscula"
              />

              <Requirement
                valid={hasLowercase}
                label="Uma letra minúscula"
              />

              <Requirement
                valid={hasNumber}
                label="Pelo menos um número"
              />

              <Requirement
                valid={passwordsMatch}
                label="As senhas coincidem"
              />
            </View>

            <Pressable
              style={[
                styles.button,
                (!validPassword || saving) &&
                  styles.disabled,
              ]}
              disabled={!validPassword || saving}
              onPress={() => void handleSave()}
            >
              {saving ? (
                <ActivityIndicator color={DARK} />
              ) : (
                <Text style={styles.buttonText}>
                  DEFINIR SENHA
                </Text>
              )}
            </Pressable>
          </>
        )}

        {error ? (
          <Text style={styles.error}>
            {error}
          </Text>
        ) : null}
      </View>

      <Text style={styles.footer}>
        BARBER • Área segura de acesso
      </Text>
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
    color: LIGHT,
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: 4,
  },

  gold: {
    color: GOLD,
  },

  card: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#353535',
    borderRadius: 10,
    padding: 26,
    gap: 14,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
  },

  title: {
    color: LIGHT,
    fontSize: 28,
    fontWeight: '800',
  },

  description: {
    color: MUTED,
    fontSize: 14,
    lineHeight: 22,
  },

  accountBox: {
    backgroundColor: '#101010',
    borderWidth: 1,
    borderColor: '#303030',
    borderRadius: 6,
    padding: 16,
    gap: 6,
    marginVertical: 6,
  },

  accountLabel: {
    color: GOLD,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },

  accountName: {
    color: LIGHT,
    fontSize: 16,
    fontWeight: '700',
  },

  accountEmail: {
    color: MUTED,
    fontSize: 13,
  },

  label: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '600',
  },

  input: {
    color: LIGHT,
    backgroundColor: '#101010',
    borderWidth: 1,
    borderColor: '#353535',
    borderRadius: 5,
    padding: 14,
    fontSize: 15,
  },

  showPassword: {
    color: GOLD,
    fontSize: 12,
    alignSelf: 'flex-end',
  },

  requirements: {
    gap: 8,
    padding: 14,
    backgroundColor: '#101010',
    borderRadius: 6,
  },

  requirementsTitle: {
    color: MUTED,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 4,
  },

  requirement: {
    color: MUTED,
    fontSize: 12,
  },

  requirementValid: {
    color: '#86EFAC',
  },

  button: {
    backgroundColor: GOLD,
    borderRadius: 5,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    width: '100%',
  },

  buttonText: {
    color: DARK,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
  },

  disabled: {
    opacity: 0.4,
  },

  error: {
    color: '#F87171',
    fontSize: 13,
    lineHeight: 20,
  },

  center: {
    alignItems: 'center',
    gap: 18,
    paddingVertical: 16,
  },

  successIcon: {
    color: '#86EFAC',
    fontSize: 48,
    fontWeight: '800',
  },

  footer: {
    color: '#777777',
    fontSize: 12,
  },
});
