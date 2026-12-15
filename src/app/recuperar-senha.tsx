import { router } from 'expo-router';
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

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';

const RESET_URL =
  'https://barber1-4uq6.vercel.app/redefinir-senha';

export default function RecuperarSenhaScreen() {
  const { establishment } = useEstablishment();

  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const lock = useRef(false);

  async function handleSend() {
    if (lock.current || sent) return;

    setError('');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Informe um e-mail válido.');
      return;
    }

    lock.current = true;
    setSending(true);

    try {
      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(
          email.trim(),
          { redirectTo: RESET_URL }
        );

      if (resetError) throw resetError;

      setSent(true);
    } catch {
      setError(
        'Não foi possível concluir a solicitação. Aguarde alguns minutos e tente novamente.'
      );
    } finally {
      lock.current = false;
      setSending(false);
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
          RECUPERAÇÃO DE ACESSO
        </Text>

        <Text style={styles.title}>
          {sent
            ? 'Verifique seu e-mail.'
            : 'Esqueceu sua senha?'}
        </Text>

        <Text style={styles.description}>
          {sent
            ? 'Se existir uma conta vinculada ao endereço informado, você receberá instruções para redefinir sua senha.'
            : 'Informe seu e-mail para solicitar um link de recuperação.'}
        </Text>

        {!sent && (
          <>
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
              editable={!sending}
            />

            <Pressable
              style={[
                styles.button,
                sending && styles.disabled,
              ]}
              disabled={sending}
              onPress={handleSend}
            >
              {sending ? (
                <ActivityIndicator color={DARK} />
              ) : (
                <Text style={styles.buttonText}>
                  ENVIAR LINK DE RECUPERAÇÃO
                </Text>
              )}
            </Pressable>
          </>
        )}

        {error ? (
          <Text style={styles.error}>{error}</Text>
        ) : null}

        <Pressable
          disabled={sending}
          onPress={() => router.replace('/login')}
        >
          <Text style={styles.link}>
            Voltar ao login
          </Text>
        </Pressable>
      </View>

      <Text style={styles.footer}>
        {establishment.business_name} • Área segura de acesso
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
    color: '#F3EFE7',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 3,
    textAlign: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 450,
    backgroundColor: '#171717',
    borderWidth: 1,
    borderColor: '#353535',
    borderRadius: 10,
    padding: 26,
    gap: 16,
  },
  eyebrow: {
    color: GOLD,
    fontSize: 11,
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
    padding: 15,
    fontSize: 15,
  },
  button: {
    backgroundColor: GOLD,
    padding: 16,
    borderRadius: 5,
    alignItems: 'center',
  },
  buttonText: {
    color: DARK,
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.5,
  },
  link: {
    color: GOLD,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
  },
  error: {
    color: '#F87171',
    fontSize: 13,
    lineHeight: 20,
  },
  footer: {
    color: '#888888',
    fontSize: 12,
    textAlign: 'center',
  },
});