import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import ProfessionalServicesModal from '@/components/professional-services-modal';
import ProfessionalAccountModal from '@/components/professional-account-modal';
import ProfessionalHoursModal from '@/components/professional-hours-modal';
import ProfessionalBreaksModal from '@/components/professional-breaks-modal';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import ProfessionalAvatar from '@/components/professional-avatar';
import {
  createProfessional,
  getProfessionals,
  toggleProfessionalStatus,
  updateProfessional,
} from '@/services/professional-api';

import type {
  Professional,
  ProfessionalFormData,
} from '@/types/professional';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

export default function AdminProfessionalsScreen() {
  const [professionals, setProfessionals] =
    useState<Professional[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingStatus, setChangingStatus] =
    useState(false);

  const [search, setSearch] = useState('');
  const [selectedProfessional, setSelectedProfessional] =
  useState<Professional | null>(null);
  const [accountProfessional, setAccountProfessional] =
  useState<Professional | null>(null);
  const [hoursProfessional, setHoursProfessional] =
  useState<Professional | null>(null);
  const [breaksProfessional, setBreaksProfessional] =
  useState<Professional | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formError, setFormError] = useState('');

  const [modalVisible, setModalVisible] =
    useState(false);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [name, setName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [bio, setBio] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [active, setActive] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      getProfessionals()
        .then((data) => {
          if (!mounted) return;

          setProfessionals(data);
          setError('');
        })
        .catch((err) => {
          if (!mounted) return;

          console.error(err);
          setError(
            'Não foi possível carregar os profissionais.'
          );
        })
        .finally(() => {
          if (mounted) {
            setLoading(false);
          }
        });

      return () => {
        mounted = false;
      };
    }, [])
  );

  async function loadProfessionals() {
    setLoading(true);
    setError('');

    try {
      const data = await getProfessionals();
      setProfessionals(data);
    } catch (err) {
      console.error(err);
      setError(
        'Não foi possível atualizar os profissionais.'
      );
    } finally {
      setLoading(false);
    }
  }

  function openCreateModal() {
    setEditingId(null);
    setName('');
    setSpecialty('');
    setBio('');
    setImageUrl('');
    setActive(true);
    setFormError('');
    setSuccess('');
    setModalVisible(true);
  }

  function openEditModal(professional: Professional) {
    setEditingId(professional.id);
    setName(professional.name);
    setSpecialty(professional.specialty);
    setBio(professional.bio ?? '');
    setImageUrl(professional.image_url ?? '');
    setActive(professional.active);
    setFormError('');
    setSuccess('');
    setModalVisible(true);
  }

  async function handleSave() {
    if (saving) return;

    setFormError('');

    if (name.trim().length < 3) {
      setFormError(
        'Informe um nome com pelo menos 3 caracteres.'
      );
      return;
    }

    if (specialty.trim().length < 3) {
      setFormError(
        'Informe uma especialidade válida.'
      );
      return;
    }

    if (imageUrl.trim()) {
      try {
        const url = new URL(imageUrl.trim());

        if (url.protocol !== 'https:') {
          throw new Error('Invalid protocol');
        }
      } catch {
        setFormError(
          'Informe uma URL HTTPS válida para a fotografia.'
        );
        return;
      }
    }

    const payload: ProfessionalFormData = {
      name: name.trim(),
      specialty: specialty.trim(),
      bio: bio.trim() || null,
      image_url: imageUrl.trim() || null,
      active,
    };

    setSaving(true);

    try {
      if (editingId) {
        await updateProfessional(editingId, payload);
      } else {
        await createProfessional(payload);
      }

      setModalVisible(false);

      setSuccess(
        editingId
          ? 'Profissional atualizado com sucesso!'
          : 'Profissional cadastrado com sucesso!'
      );

      await loadProfessionals();
    } catch (err) {
      console.error(err);
      setFormError(
        'Não foi possível salvar o profissional.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(
    professional: Professional
  ) {
    if (changingStatus) return;

    setChangingStatus(true);
    setError('');
    setSuccess('');

    try {
      await toggleProfessionalStatus(
        professional.id,
        !professional.active
      );

      setSuccess(
        professional.active
          ? 'Profissional desativado com sucesso!'
          : 'Profissional ativado com sucesso!'
      );

      await loadProfessionals();
    } catch (err) {
      console.error(err);
      setError(
        'Não foi possível alterar o status.'
      );
    } finally {
      setChangingStatus(false);
    }
  }

  const filteredProfessionals = professionals.filter(
    (professional) => {
      const term = search.trim().toLowerCase();

      return (
        professional.name.toLowerCase().includes(term) ||
        professional.specialty
          .toLowerCase()
          .includes(term)
      );
    }
  );

  const activeCount = professionals.filter(
    (professional) => professional.active
  ).length;

  const busy = loading || saving || changingStatus;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.replace('/admin')}
        >
          <Text style={styles.logo}>
            BARBER<Text style={styles.gold}>.</Text>
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.replace('/admin')}
        >
          <Text style={styles.backText}>
            VOLTAR AO PAINEL
          </Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <Text style={styles.eyebrow}>
          PAINEL ADMINISTRATIVO / PROFISSIONAIS
        </Text>

        <Text style={styles.title}>
          Gerenciar profissionais
        </Text>

        <Text style={styles.description}>
          Administre sua equipe e suas especialidades.
        </Text>

        <View style={styles.stats}>
          {[
            {
              label: 'Total de profissionais',
              value: professionals.length,
            },
            {
              label: 'Ativos',
              value: activeCount,
            },
            {
              label: 'Inativos',
              value: professionals.length - activeCount,
            },
          ].map((stat) => (
            <View
              key={stat.label}
              style={styles.statCard}
            >
              <Text style={styles.statLabel}>
                {stat.label}
              </Text>

              <Text style={styles.statValue}>
                {stat.value}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.toolbar}>
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar profissional..."
            placeholderTextColor="#777777"
          />

          <Pressable
            style={[
              styles.primaryButton,
              busy && styles.disabled,
            ]}
            disabled={busy}
            onPress={openCreateModal}
          >
            <Text style={styles.primaryButtonText}>
              + NOVO PROFISSIONAL
            </Text>
          </Pressable>
        </View>

        {error ? (
          <View style={styles.messageBox}>
            <Text style={styles.error}>
              {error}
            </Text>

            <Pressable
              disabled={busy}
              onPress={() => void loadProfessionals()}
            >
              <Text style={styles.gold}>
                Tentar novamente
              </Text>
            </Pressable>
          </View>
        ) : null}

        {success ? (
          <Text style={styles.success}>
            {success}
          </Text>
        ) : null}

        {loading ? (
          <ActivityIndicator
            color={GOLD}
            size="large"
            style={styles.loader}
          />
        ) : filteredProfessionals.length === 0 ? (
          <Text style={styles.description}>
            Nenhum profissional encontrado.
          </Text>
        ) : (
          <View style={styles.grid}>
            {filteredProfessionals.map(
              (professional) => (
                <View
                  key={professional.id}
                  style={styles.card}
                >
                  <View style={styles.cardHeader}>
                      <ProfessionalAvatar
                        name={professional.name}
                        imageUrl={professional.image_url}
                        imageStyle={styles.avatar}
                        placeholderStyle={styles.avatarPlaceholder}
                        initialStyle={styles.initial}
                      />
                      <View
                        style={styles.avatarPlaceholder}
                      >
                        <Text style={styles.initial}>
                          {professional.name
                            .charAt(0)
                            .toUpperCase()}
                        </Text>
                      </View>

                    <View style={styles.cardInfo}>
                      <Text style={styles.name}>
                        {professional.name}
                      </Text>

                      <Text style={styles.specialty}>
                        {professional.specialty}
                      </Text>

                      <Text
                        style={[
                          styles.status,
                          {
                            color: professional.active
                              ? '#86EFAC'
                              : MUTED,
                          },
                        ]}
                      >
                        {professional.active
                          ? 'ATIVO'
                          : 'INATIVO'}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.description}>
                    {professional.bio ||
                      'Nenhuma descrição cadastrada.'}
                  </Text>

                  <View style={styles.accountBox}>
                    <Text style={styles.accountLabel}>
                      CONTA DE ACESSO
                    </Text>

                    <Text
                      style={[
                        styles.accountStatus,
                        {
                          color: professional.profile_id
                            ? '#86EFAC'
                            : MUTED,
                        },
                      ]}
                    >
                      {professional.profile_id
                        ? 'Conta vinculada'
                        : 'Conta não vinculada'}
                    </Text>
                  </View>

                  <View style={styles.actions}>
                    <Pressable
                      style={styles.secondaryButton}
                      disabled={busy}
                      onPress={() =>
                        openEditModal(professional)
                      }
                    >
                      <Text
                        style={styles.secondaryButtonText}
                      >
                        EDITAR
                      </Text>
                    </Pressable>

                    <Pressable
                      style={styles.secondaryButton}
                      disabled={busy}
                      onPress={() => {
                        setSuccess('');
                        setSelectedProfessional(professional);
                         }}
                        >
                     <Text style={styles.secondaryButtonText}>
                            SERVIÇOS
                     </Text>
                    </Pressable>

                    <Pressable
                        style={styles.secondaryButton}
                        disabled={busy}
                        onPress={() => {
                           setSuccess('');
                           setHoursProfessional(professional);
                         }}
                        >
                        <Text style={styles.secondaryButtonText}>
                                HORÁRIOS
                        </Text>
                    </Pressable>

                    <Pressable
                      style={styles.secondaryButton}
                      disabled={busy}
                      onPress={() => {
                        setSuccess('');
                        setBreaksProfessional(professional);
                      }}
                    >
                      <Text style={styles.secondaryButtonText}>
                        INTERVALOS
                      </Text>
                    </Pressable>

                     {!professional.profile_id && professional.active ? (
                    <Pressable
                      style={styles.secondaryButton}
                      disabled={busy}
                      onPress={() => {
                        setSuccess('');
                        setAccountProfessional(professional);
                    }}
                   >
                    <Text style={styles.secondaryButtonText}>
                        CRIAR CONTA
                    </Text>
                    </Pressable>
                   ) : null}

                    <Pressable
                      style={[
                        styles.statusButton,
                        busy && styles.disabled,
                      ]}
                      disabled={busy}
                      onPress={() =>
                        void handleToggle(professional)
                      }
                    >
                      <Text
                        style={styles.statusButtonText}
                      >
                        {professional.active
                          ? 'DESATIVAR'
                          : 'ATIVAR'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )
            )}
          </View>
        )}
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!saving) {
            setModalVisible(false);
          }
        }}
      >
        <View style={styles.modalOverlay}>
          <ScrollView
            style={styles.modal}
            contentContainerStyle={styles.modalContent}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.eyebrow}>
              GERENCIAMENTO DE PROFISSIONAIS
            </Text>

            <Text style={styles.modalTitle}>
              {editingId
                ? 'Editar profissional'
                : 'Novo profissional'}
            </Text>

            <Text style={styles.label}>
              Nome do profissional
            </Text>

            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Nome completo"
              placeholderTextColor="#777777"
              editable={!saving}
            />

            <Text style={styles.label}>
              Especialidade
            </Text>

            <TextInput
              style={styles.input}
              value={specialty}
              onChangeText={setSpecialty}
              placeholder="Ex.: Barbeiro"
              placeholderTextColor="#777777"
              editable={!saving}
            />

            <View style={styles.specialtyOptions}>
              {[
                'Barbeiro',
                'Manicure',
                'Pedicure',
                'Manicure e Pedicure',
              ].map((option) => (
                <Pressable
                  key={option}
                  disabled={saving}
                  onPress={() => setSpecialty(option)}
                  style={[
                    styles.option,
                    specialty === option &&
                      styles.selectedOption,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      specialty === option &&
                        styles.selectedOptionText,
                    ]}
                  >
                    {option}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>
              Descrição profissional
            </Text>

            <TextInput
              style={[styles.input, styles.textArea]}
              value={bio}
              onChangeText={setBio}
              placeholder="Experiência e especialidades..."
              placeholderTextColor="#777777"
              multiline
              editable={!saving}
            />

            <Text style={styles.label}>
              URL da fotografia
            </Text>

            <TextInput
              style={styles.input}
              value={imageUrl}
              onChangeText={setImageUrl}
              placeholder="https://..."
              placeholderTextColor="#777777"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              editable={!saving}
            />

            <Text style={styles.helperText}>
              Campo opcional. O envio de imagens será
              implementado posteriormente.
            </Text>

            <View style={styles.switchRow}>
              <Text style={styles.label}>
                Profissional ativo
              </Text>

              <Switch
                value={active}
                onValueChange={setActive}
                disabled={saving}
                trackColor={{
                  false: '#444444',
                  true: GOLD,
                }}
                thumbColor={LIGHT}
              />
            </View>

            {!active ? (
              <Text style={styles.warning}>
                Profissionais inativos não estarão
                disponíveis para novos agendamentos.
              </Text>
            ) : null}

            {formError ? (
              <Text style={styles.error}>
                {formError}
              </Text>
            ) : null}

            <View style={styles.modalActions}>
              <Pressable
                style={styles.secondaryButton}
                disabled={saving}
                onPress={() =>
                  setModalVisible(false)
                }
              >
                <Text
                  style={styles.secondaryButtonText}
                >
                  CANCELAR
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.primaryButton,
                  saving && styles.disabled,
                ]}
                disabled={saving}
                onPress={() => void handleSave()}
              >
                {saving ? (
                  <ActivityIndicator color={DARK} />
                ) : (
                  <Text
                    style={styles.primaryButtonText}
                  >
                    SALVAR PROFISSIONAL
                  </Text>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </View>
                  </Modal>

      {selectedProfessional ? (
        <ProfessionalServicesModal
          key={selectedProfessional.id}
          professional={selectedProfessional}
          onClose={() => {
            setSelectedProfessional(null);
          }}
          onSaved={() => {
            setSelectedProfessional(null);
            setSuccess(
              'Serviços vinculados com sucesso!'
            );
          }}
        />
      ) : null}

      {accountProfessional ? (
        <ProfessionalAccountModal
          key={accountProfessional.id}
          professional={accountProfessional}
          onClose={() => {
            setAccountProfessional(null);
            void loadProfessionals();
          }}
          onSaved={() => {
            setAccountProfessional(null);
            setSuccess(
              'Conta profissional criada com sucesso!'
            );
            void loadProfessionals();
          }}
        />
      ) : null}
        {hoursProfessional ? (
            <ProfessionalHoursModal
                key={hoursProfessional.id}
                professional={hoursProfessional}
                onClose={() => {
                 setHoursProfessional(null);
               }}
                 onSaved={() => {
                  setHoursProfessional(null);
                  setSuccess(
                'Jornada profissional salva com sucesso!'
             );
        }}
    />
    ) : null}
        {breaksProfessional ? (
          <ProfessionalBreaksModal
            key={breaksProfessional.id}
              professional={breaksProfessional}
            onClose={() => {
          setBreaksProfessional(null);
        }}
      />
    ) : null}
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
    alignItems: 'center',
    justifyContent: 'space-between',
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

  backText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
  },

  content: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    padding: 25,
    paddingVertical: 40,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    marginBottom: 12,
  },

  title: {
    color: LIGHT,
    fontSize: 34,
    fontWeight: '800',
    marginBottom: 10,
  },

  description: {
    color: MUTED,
    fontSize: 14,
    lineHeight: 22,
  },

  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginVertical: 30,
  },

  statCard: {
    flexGrow: 1,
    flexBasis: 140,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#303030',
    borderRadius: 8,
    padding: 20,
  },

  statLabel: {
    color: MUTED,
    fontSize: 13,
  },

  statValue: {
    color: GOLD,
    fontSize: 32,
    fontWeight: '800',
    marginTop: 8,
  },

  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    marginBottom: 25,
  },

  searchInput: {
    flexGrow: 1,
    flexBasis: 200,
    minHeight: 48,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#353535',
    borderRadius: 6,
    color: LIGHT,
    paddingHorizontal: 15,
    fontSize: 14,
  },

  primaryButton: {
    backgroundColor: GOLD,
    borderRadius: 6,
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },

  primaryButtonText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '800',
  },

  disabled: {
    opacity: 0.5,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },

  card: {
    flexGrow: 1,
    flexBasis: 320,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#303030',
    borderRadius: 8,
    padding: 22,
    gap: 16,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },

  cardInfo: {
    flex: 1,
    gap: 5,
  },

  avatar: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: '#252525',
  },

  avatarPlaceholder: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: '#252525',
    borderWidth: 1,
    borderColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },

  initial: {
    color: GOLD,
    fontSize: 26,
    fontWeight: '800',
  },

  name: {
    color: LIGHT,
    fontSize: 20,
    fontWeight: '700',
  },

  specialty: {
    color: GOLD,
    fontSize: 13,
    fontWeight: '600',
  },

  status: {
    fontSize: 10,
    fontWeight: '800',
    marginTop: 4,
  },

  accountBox: {
    backgroundColor: '#101010',
    borderRadius: 6,
    padding: 12,
    gap: 6,
  },

  accountLabel: {
    color: MUTED,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },

  accountStatus: {
    fontSize: 12,
  },

  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#303030',
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 5,
    paddingHorizontal: 16,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  secondaryButtonText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
  },

  statusButton: {
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 5,
    paddingHorizontal: 16,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  statusButtonText: {
    color: MUTED,
    fontSize: 11,
    fontWeight: '700',
  },

  messageBox: {
    gap: 10,
    marginBottom: 15,
  },

  error: {
    color: '#F87171',
    fontSize: 13,
    lineHeight: 20,
  },

  success: {
    color: '#86EFAC',
    fontSize: 13,
    marginBottom: 20,
  },

  warning: {
    color: '#FBBF24',
    fontSize: 12,
    lineHeight: 20,
    marginBottom: 15,
  },

  loader: {
    marginVertical: 40,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },

  modal: {
    flexGrow: 0,
    width: '100%',
    maxWidth: 600,
    maxHeight: '90%',
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#353535',
    borderRadius: 10,
  },

  modalContent: {
    padding: 25,
  },

  modalTitle: {
    color: LIGHT,
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 25,
  },

  label: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },

  input: {
    minHeight: 46,
    backgroundColor: '#101010',
    borderWidth: 1,
    borderColor: '#353535',
    borderRadius: 5,
    color: LIGHT,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 18,
    fontSize: 14,
  },

  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },

  helperText: {
    color: MUTED,
    fontSize: 11,
    lineHeight: 17,
    marginTop: -10,
    marginBottom: 20,
  },

  specialtyOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: -8,
    marginBottom: 20,
  },

  option: {
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },

  selectedOption: {
    backgroundColor: GOLD,
    borderColor: GOLD,
  },

  optionText: {
    color: MUTED,
    fontSize: 12,
  },

  selectedOptionText: {
    color: DARK,
    fontWeight: '700',
  },

  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },

  modalActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 25,
  },
});
