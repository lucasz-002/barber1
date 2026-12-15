import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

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

interface AccountProfileProps {
  role: 'professional' | 'client';
}

export default function AccountProfile({
  role,
}: AccountProfileProps) {

  const { session } = useAuth();

  const userId = session?.user.id;
  const email = session?.user.email ?? '';

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const [originalName, setOriginalName] = useState('');
  const [originalPhone, setOriginalPhone] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [reloadKey, setReloadKey] = useState(0);

  useFocusEffect(
    useCallback(() => {

      let active = true;

      void reloadKey;

      const timer = setTimeout(async () => {

        setLoading(true);
        setError('');
        setSuccess('');

        try {

          if (!userId) {
            throw new Error('Sessão não encontrada.');
          }

          const { data, error } = await supabase
            .from('profiles')
            .select('full_name, phone')
            .eq('id', userId)
            .single();

          if (error) throw error;

          if (!active) return;

          setName(data.full_name ?? '');
          setPhone(data.phone ?? '');

          setOriginalName(data.full_name ?? '');
          setOriginalPhone(data.phone ?? '');

        } catch (err) {

          if (!active) return;

          setError(
            err instanceof Error
              ? err.message
              : 'Não foi possível carregar o perfil.'
          );

        } finally {

          if (active) setLoading(false);

        }

      }, 0);

      return () => {
        active = false;
        clearTimeout(timer);
      };

    }, [userId, reloadKey])
  );

  const changed =
    name !== originalName ||
    phone !== originalPhone;

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0]?.toUpperCase())
    .join('');

  async function saveProfile() {

    if (saving || !userId) return;

    setError('');
    setSuccess('');

    const cleanName = name.trim();

    let cleanPhone = phone.replace(/\D/g, '');

    if (
      cleanPhone.startsWith('55') &&
      [12, 13].includes(cleanPhone.length)
    ) {
      cleanPhone = cleanPhone.slice(2);
    }

    if (
      cleanName.length < 3 ||
      cleanName.length > 150
    ) {
      setError('Informe um nome válido.');
      return;
    }

    if (![10, 11].includes(cleanPhone.length)) {
      setError('Informe um telefone válido com DDD.');
      return;
    }

    setSaving(true);

    try {

      const { data, error } = await supabase
        .from('profiles')
        .update({
          full_name: cleanName,
          phone: cleanPhone,
        })
        .eq('id', userId)
        .select('full_name, phone')
        .single();

      if (error) throw error;

      setName(data.full_name);
      setPhone(data.phone ?? '');

      setOriginalName(data.full_name);
      setOriginalPhone(data.phone ?? '');

      setSuccess('Perfil atualizado com sucesso!');

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível atualizar o perfil.'
      );

    } finally {

      setSaving(false);

    }

  }

  function discardChanges() {

    setName(originalName);
    setPhone(originalPhone);
    setError('');
    setSuccess('');

  }

  return (

    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >

      <View style={styles.container}>

        <View style={styles.header}>

          <Text style={styles.logo}>
            BARBER<Text style={styles.gold}>.</Text>
          </Text>

          <Pressable
            disabled={saving}
            onPress={() =>
              router.replace(
                role === 'professional'
                  ? '/profissional'
                  : '/cliente'
              )
            }
          >
            <Text style={styles.link}>
              VOLTAR AO PAINEL
            </Text>
          </Pressable>

        </View>

        <View style={styles.divider} />

        <Text style={styles.eyebrow}>
          {role === 'professional'
            ? 'ÁREA PROFISSIONAL'
            : 'ÁREA DO CLIENTE'}
        </Text>

        <Text style={styles.title}>
          Meu perfil
        </Text>

        <Text style={styles.muted}>
          Gerencie suas informações pessoais.
        </Text>

        {loading ? (

          <ActivityIndicator
            color={GOLD}
            size="large"
          />

        ) : error && !originalName ? (

          <View style={styles.card}>

            <Text style={styles.error}>
              {error}
            </Text>

            <Pressable
              style={styles.button}
              onPress={() =>
                setReloadKey(value => value + 1)
              }
            >
              <Text style={styles.buttonText}>
                TENTAR NOVAMENTE
              </Text>
            </Pressable>

          </View>

        ) : (

          <>

            <View style={styles.profileCard}>

              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {initials || '?'}
                </Text>
              </View>

              <Text style={styles.profileName}>
                {name}
              </Text>

              <Text style={styles.muted}>
                {email}
              </Text>

              <Text style={styles.eyebrow}>
                {role === 'professional'
                  ? 'PROFISSIONAL'
                  : 'CLIENTE'}
              </Text>

            </View>

            <View style={styles.card}>

              <Text style={styles.sectionTitle}>
                Informações pessoais
              </Text>

              <Text style={styles.label}>
                Nome completo
              </Text>

              <TextInput
                value={name}
                onChangeText={setName}
                editable={!saving}
                maxLength={150}
                style={styles.input}
                placeholder="Seu nome"
                placeholderTextColor={MUTED}
              />

              <Text style={styles.label}>
                Telefone
              </Text>

              <TextInput
                value={phone}
                onChangeText={setPhone}
                editable={!saving}
                keyboardType="phone-pad"
                maxLength={20}
                style={styles.input}
                placeholder="(81) 99999-9999"
                placeholderTextColor={MUTED}
              />

              <Text style={styles.label}>
                E-mail da conta
              </Text>

              <TextInput
                value={email}
                editable={false}
                style={[
                  styles.input,
                  styles.disabled,
                ]}
              />

              <Text style={styles.muted}>
                O e-mail é utilizado para acessar
                sua conta.
              </Text>

              {!!error && (
                <Text style={styles.error}>
                  {error}
                </Text>
              )}

              {!!success && (
                <Text style={styles.success}>
                  {success}
                </Text>
              )}

              <Pressable
                disabled={!changed || saving}
                onPress={saveProfile}
                style={[
                  styles.button,
                  (!changed || saving) &&
                    styles.disabled,
                ]}
              >

                {saving ? (

                  <ActivityIndicator color={DARK} />

                ) : (

                  <Text style={styles.buttonText}>
                    SALVAR ALTERAÇÕES
                  </Text>

                )}

              </Pressable>

              <Pressable
                disabled={!changed || saving}
                onPress={discardChanges}
                style={[
                  styles.outlineButton,
                  (!changed || saving) &&
                    styles.disabled,
                ]}
              >
                <Text style={styles.link}>
                  DESCARTAR ALTERAÇÕES
                </Text>
              </Pressable>

            </View>

            <View style={styles.card}>

              <Text style={styles.sectionTitle}>
                Segurança da conta
              </Text>

              <Text style={styles.muted}>
                Mantenha seus dados atualizados
                e nunca compartilhe sua senha.
              </Text>

            </View>

          </>

        )}

        <Text style={styles.footer}>
          BARBER — Meu perfil
        </Text>

      </View>

    </ScrollView>

  );
}

const styles = StyleSheet.create({

  screen: {
    flex: 1,
    backgroundColor: DARK,
  },

  content: {
    padding: 20,
    flexGrow: 1,
  },

  container: {
    width: '100%',
    maxWidth: 750,
    alignSelf: 'center',
    gap: 18,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },

  logo: {
    color: LIGHT,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 2,
  },

  gold: {
    color: GOLD,
  },

  link: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },

  divider: {
    height: 1,
    backgroundColor: '#333333',
  },

  eyebrow: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
  },

  title: {
    color: LIGHT,
    fontSize: 32,
    fontWeight: '900',
  },

  muted: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 21,
  },

  profileCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },

  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#29251D',
    borderWidth: 1,
    borderColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    color: GOLD,
    fontSize: 30,
    fontWeight: '900',
  },

  profileName: {
    color: LIGHT,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },

  card: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 12,
    padding: 20,
    gap: 14,
  },

  sectionTitle: {
    color: LIGHT,
    fontSize: 18,
    fontWeight: '800',
  },

  label: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '700',
  },

  input: {
    backgroundColor: DARK,
    color: LIGHT,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    minHeight: 48,
    paddingHorizontal: 14,
    fontSize: 14,
  },

  button: {
    backgroundColor: GOLD,
    borderRadius: 6,
    padding: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '900',
  },

  outlineButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
    padding: 15,
    alignItems: 'center',
  },

  disabled: {
    opacity: 0.45,
  },

  error: {
    color: '#F87171',
    fontSize: 13,
  },

  success: {
    color: '#4ADE80',
    fontSize: 13,
  },

  footer: {
    color: MUTED,
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 20,
  },

});