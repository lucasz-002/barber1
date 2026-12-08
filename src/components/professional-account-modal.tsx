
import { useState } from 'react';

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  createProfessionalAccount,
} from '@/services/professional-api';

import type { Professional } from '@/types/professional';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

interface Props {
  professional: Professional;
  onClose: () => void;
  onSaved: () => void;
}

export default function ProfessionalAccountModal({
  professional,
  onClose,
  onSaved,
}: Props) {
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [saving, setSaving] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState('');

  const normalizedEmail =
    email.trim().toLowerCase();

  const normalizedPhone =
    phone.replace(/\D/g, '');

  const validEmail =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      normalizedEmail
    ) && normalizedEmail.length <= 254;

  const validPhone =
    normalizedPhone.length === 0 ||
    /^\d{10,11}$/.test(normalizedPhone);

  const canCreate =
    validEmail &&
    validPhone &&
    professional.active &&
    !professional.profile_id &&
    !saving &&
    !completed;

  async function handleCreate() {
    if (!canCreate) return;

    setSaving(true);
    setError('');

    try {
      await createProfessionalAccount({
        professionalId: professional.id,
        email: normalizedEmail,
        phone: normalizedPhone,
      });

      setCompleted(true);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível criar a conta.'
      );

    } finally {
      setSaving(false);
    }
  }

  function handleClose() {
    if (saving) return;

    if (completed) {
      onSaved();
      return;
    }

    onClose();
  }

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.eyebrow}>
              GERENCIAMENTO DE PROFISSIONAIS
            </Text>

            {completed ? (
              <View style={styles.successContainer}>
                <Text style={styles.successIcon}>
                  ✓
                </Text>

                <Text style={styles.title}>
                  Conta criada!
                </Text>

                <Text style={styles.description}>
                  A conta profissional foi vinculada
                  com sucesso. O convite foi solicitado
                  para o seguinte endereço:
                </Text>

                <View style={styles.accountBox}>
                  <Text style={styles.accountLabel}>
                    E-MAIL PROFISSIONAL
                  </Text>

                  <Text style={styles.accountName}>
                    {normalizedEmail}
                  </Text>
                </View>

                <Text style={styles.description}>
                  O profissional deverá verificar
                  sua caixa de entrada e definir
                  sua própria senha.
                </Text>

                <Pressable
                  style={styles.primaryButton}
                  onPress={onSaved}
                >
                  <Text style={styles.primaryText}>
                    CONCLUIR
                  </Text>
                </Pressable>
              </View>
            ) : (
              <>
                <Text style={styles.title}>
                  Criar conta de acesso
                </Text>

                <Text style={styles.description}>
                  Convide este profissional para
                  acessar sua área exclusiva no BARBER.
                </Text>

                <View style={styles.professional}>
                  <View style={styles.avatar}>
                    <Text style={styles.initial}>
                      {professional.name
                        .charAt(0)
                        .toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.professionalInfo}>
                    <Text style={styles.name}>
                      {professional.name}
                    </Text>

                    <Text style={styles.specialty}>
                      {professional.specialty}
                    </Text>

                    <Text style={styles.status}>
                      {professional.profile_id
                        ? 'Conta vinculada'
                        : 'Conta não vinculada'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.label}>
                  E-mail profissional *
                </Text>

                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="profissional@exemplo.com"
                  placeholderTextColor="#777777"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  maxLength={254}
                  editable={!saving}
                />

                <Text style={styles.label}>
                  Telefone (opcional)
                </Text>

                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="(00) 00000-0000"
                  placeholderTextColor="#777777"
                  keyboardType="phone-pad"
                  maxLength={15}
                  editable={!saving}
                />

                {!validPhone ? (
                  <Text style={styles.error}>
                    Informe um telefone com DDD.
                  </Text>
                ) : null}

                <Text style={styles.label}>
                  Tipo de acesso
                </Text>

                <View style={styles.roleBox}>
                  <Text style={styles.roleText}>
                    PROFISSIONAL
                  </Text>

                  <Text style={styles.helperText}>
                    Permissão definida pelo sistema.
                  </Text>
                </View>

                <View style={styles.notice}>
                  <Text style={styles.noticeTitle}>
                    CONVITE POR E-MAIL
                  </Text>

                  <Text style={styles.helperText}>
                    O profissional receberá um convite
                    para configurar sua senha.
                    O administrador não terá acesso
                    à senha escolhida.
                  </Text>
                </View>

                {!professional.active ? (
                  <Text style={styles.error}>
                    Este profissional está inativo.
                  </Text>
                ) : null}

                {professional.profile_id ? (
                  <Text style={styles.error}>
                    Este profissional já possui
                    uma conta vinculada.
                  </Text>
                ) : null}

                {error ? (
                  <Text style={styles.error}>
                    {error}
                  </Text>
                ) : null}

                <View style={styles.actions}>
                  <Pressable
                    style={styles.secondaryButton}
                    disabled={saving}
                    onPress={handleClose}
                  >
                    <Text style={styles.secondaryText}>
                      CANCELAR
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.primaryButton,
                      !canCreate && styles.disabled,
                    ]}
                    disabled={!canCreate}
                    onPress={() => void handleCreate()}
                  >
                    {saving ? (
                      <ActivityIndicator color={DARK} />
                    ) : (
                      <Text style={styles.primaryText}>
                        CRIAR CONTA
                      </Text>
                    )}
                  </Pressable>
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },

  modal: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '92%',
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#353535',
    borderRadius: 10,
    overflow: 'hidden',
  },

  content: {
    padding: 24,
    gap: 16,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 10,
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

  professional: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#101010',
    borderWidth: 1,
    borderColor: '#303030',
    borderRadius: 6,
    padding: 16,
    gap: 14,
  },

  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: GOLD,
    backgroundColor: '#252525',
    alignItems: 'center',
    justifyContent: 'center',
  },

  initial: {
    color: GOLD,
    fontSize: 24,
    fontWeight: '800',
  },

  professionalInfo: {
    flex: 1,
    gap: 5,
  },

  name: {
    color: LIGHT,
    fontSize: 17,
    fontWeight: '700',
  },

  specialty: {
    color: GOLD,
    fontSize: 13,
  },

  status: {
    color: MUTED,
    fontSize: 12,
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
    fontSize: 14,
  },

  roleBox: {
    backgroundColor: '#211D15',
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 5,
    padding: 14,
    gap: 6,
  },

  roleText: {
    color: GOLD,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
  },

  helperText: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 19,
  },

  notice: {
    backgroundColor: '#101010',
    borderRadius: 5,
    padding: 14,
    gap: 8,
  },

  noticeTitle: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },

  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },

  primaryButton: {
    backgroundColor: GOLD,
    paddingHorizontal: 22,
    paddingVertical: 15,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  primaryText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '800',
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: GOLD,
    paddingHorizontal: 22,
    paddingVertical: 15,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  secondaryText: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '700',
  },

  disabled: {
    opacity: 0.4,
  },

  error: {
    color: '#F87171',
    fontSize: 13,
    lineHeight: 20,
  },

  successContainer: {
    gap: 18,
  },

  successIcon: {
    color: '#86EFAC',
    fontSize: 48,
    fontWeight: '800',
    textAlign: 'center',
  },

  accountBox: {
    backgroundColor: '#101010',
    borderWidth: 1,
    borderColor: '#303030',
    borderRadius: 6,
    padding: 16,
    gap: 8,
  },

  accountLabel: {
    color: GOLD,
    fontSize: 10,
    fontWeight: '700',
  },

  accountName: {
    color: LIGHT,
    fontSize: 15,
    fontWeight: '600',
  },
});
