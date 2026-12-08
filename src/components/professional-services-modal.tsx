
import { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getServices } from '@/services/service-api';

import {
  getProfessionalServiceIds,
  setProfessionalServices,
} from '@/services/professional-api';

import type { Professional } from '@/types/professional';
import type { ServiceWithCategory } from '@/types/service';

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

export default function ProfessionalServicesModal({
  professional,
  onClose,
  onSaved,
}: Props) {
  const [services, setServices] =
    useState<ServiceWithCategory[]>([]);

  const [selectedIds, setSelectedIds] =
    useState<string[]>([]);

  const [originalIds, setOriginalIds] =
    useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    Promise.all([
      getServices(),
      getProfessionalServiceIds(professional.id),
    ])
      .then(([serviceData, linkedIds]) => {
        if (!mounted) return;

        setServices(serviceData);
        setSelectedIds(linkedIds);
        setOriginalIds(linkedIds);
        setLoadFailed(false);
      })
      .catch((err) => {
        if (!mounted) return;

        console.error(err);
        setLoadFailed(true);
        setError(
          'Não foi possível carregar os serviços.'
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
  }, [professional.id]);

  function isAvailable(
    service: ServiceWithCategory
  ) {
    return (
      service.active &&
      service.categories?.active === true &&
      service.categories.slug !== 'bebidas'
    );
  }

  function toggleService(
    service: ServiceWithCategory
  ) {
    if (saving || loading) return;

    setSelectedIds((previous) => {
      if (previous.includes(service.id)) {
        return previous.filter(
          (id) => id !== service.id
        );
      }

      if (
        !isAvailable(service) &&
        !originalIds.includes(service.id)
      ) {
        return previous;
      }

      return [...previous, service.id];
    });
  }

  async function handleSave() {
    if (saving || loading || loadFailed) return;

    setSaving(true);
    setError('');

    try {
      await setProfessionalServices(
        professional.id,
        selectedIds
      );

      onSaved();
    } catch (err) {
      console.error(err);

      setError(
        'Não foi possível salvar as vinculações. ' +
        'Verifique os serviços e tente novamente.'
      );
    } finally {
      setSaving(false);
    }
  }

  const visibleServices = services.filter(
    (service) =>
      isAvailable(service) ||
      originalIds.includes(service.id)
  );

  const groupedServices = visibleServices.reduce<
    Record<string, ServiceWithCategory[]>
  >((groups, service) => {
    const category =
      service.categories?.name || 'Sem categoria';

    if (!groups[category]) {
      groups[category] = [];
    }

    groups[category].push(service);

    return groups;
  }, {});

  const categoryNames = Object.keys(
    groupedServices
  ).sort((a, b) => a.localeCompare(b, 'pt-BR'));

  const hasChanges =
    selectedIds.length !== originalIds.length ||
    selectedIds.some(
      (id) => !originalIds.includes(id)
    );

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!saving) onClose();
      }}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.header}>
            <Text style={styles.eyebrow}>
              GERENCIAMENTO DE PROFISSIONAIS
            </Text>

            <Text style={styles.title}>
              Vincular serviços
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
              </View>
            </View>

            <Text style={styles.description}>
              Selecione os serviços que este
              profissional está habilitado a realizar.
            </Text>
          </View>

          <ScrollView
            style={styles.servicesContainer}
            contentContainerStyle={styles.servicesContent}
            keyboardShouldPersistTaps="handled"
          >
            {loading ? (
              <ActivityIndicator
                color={GOLD}
                size="large"
                style={styles.loader}
              />
            ) : loadFailed ? (
              <Text style={styles.error}>
                Feche o modal e tente novamente.
              </Text>
            ) : categoryNames.length === 0 ? (
              <Text style={styles.description}>
                Nenhum serviço disponível.
                Cadastre ou ative serviços no painel.
              </Text>
            ) : (
              categoryNames.map((category) => (
                <View
                  key={category}
                  style={styles.category}
                >
                  <Text style={styles.categoryTitle}>
                    {category.toUpperCase()}
                  </Text>

                  {groupedServices[category].map(
                    (service) => {
                      const selected =
                        selectedIds.includes(service.id);

                      const available =
                        isAvailable(service);

                      return (
                        <Pressable
                          key={service.id}
                          accessibilityRole="checkbox"
                          accessibilityState={{
                            checked: selected,
                            disabled: saving,
                          }}
                          disabled={saving}
                          onPress={() =>
                            toggleService(service)
                          }
                          style={[
                            styles.serviceCard,
                            selected &&
                              styles.selectedCard,
                          ]}
                        >
                          <View
                            style={[
                              styles.checkbox,
                              selected &&
                                styles.checked,
                            ]}
                          >
                            {selected ? (
                              <Text style={styles.check}>
                                ✓
                              </Text>
                            ) : null}
                          </View>

                          <View style={styles.serviceInfo}>
                            <Text style={styles.serviceName}>
                              {service.name}
                            </Text>

                            <Text style={styles.serviceDetails}>
                              {service.duration_minutes} min
                              {' • '}
                              {Number(
                                service.price
                              ).toLocaleString('pt-BR', {
                                style: 'currency',
                                currency: 'BRL',
                              })}
                            </Text>

                            {!available ? (
                              <Text style={styles.warning}>
                                Serviço indisponível
                              </Text>
                            ) : null}
                          </View>
                        </Pressable>
                      );
                    }
                  )}
                </View>
              ))
            )}
          </ScrollView>

          <View style={styles.footer}>
            <Text style={styles.counter}>
              {selectedIds.length} serviço(s)
              selecionado(s)
            </Text>

            {error ? (
              <Text style={styles.error}>
                {error}
              </Text>
            ) : null}

            <View style={styles.actions}>
              <Pressable
                style={styles.cancelButton}
                disabled={saving}
                onPress={onClose}
              >
                <Text style={styles.cancelText}>
                  CANCELAR
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.saveButton,
                  (
                    saving ||
                    loading ||
                    loadFailed ||
                    !hasChanges
                  ) && styles.disabled,
                ]}
                disabled={
                  saving ||
                  loading ||
                  loadFailed ||
                  !hasChanges
                }
                onPress={() => void handleSave()}
              >
                {saving ? (
                  <ActivityIndicator color={DARK} />
                ) : (
                  <Text style={styles.saveText}>
                    SALVAR VINCULAÇÕES
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },

  modal: {
    width: '100%',
    maxWidth: 620,
    maxHeight: '92%',
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#353535',
    borderRadius: 10,
    overflow: 'hidden',
  },

  header: {
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#303030',
  },

  eyebrow: {
    color: GOLD,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    marginBottom: 10,
  },

  title: {
    color: LIGHT,
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 20,
  },

  professional: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },

  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#252525',
    borderWidth: 1,
    borderColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },

  initial: {
    color: GOLD,
    fontSize: 23,
    fontWeight: '800',
  },

  professionalInfo: {
    flex: 1,
    gap: 4,
  },

  name: {
    color: LIGHT,
    fontSize: 18,
    fontWeight: '700',
  },

  specialty: {
    color: GOLD,
    fontSize: 13,
  },

  description: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 20,
  },

  servicesContainer: {
    flexGrow: 0,
    flexShrink: 1,
  },

  servicesContent: {
    padding: 24,
    gap: 24,
  },

  category: {
    gap: 10,
  },

  categoryTitle: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 4,
  },

  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#353535',
    backgroundColor: '#101010',
    borderRadius: 6,
  },

  selectedCard: {
    borderColor: GOLD,
    backgroundColor: '#211D15',
  },

  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#777777',
    alignItems: 'center',
    justifyContent: 'center',
  },

  checked: {
    backgroundColor: GOLD,
    borderColor: GOLD,
  },

  check: {
    color: DARK,
    fontSize: 16,
    fontWeight: '900',
  },

  serviceInfo: {
    flex: 1,
    gap: 5,
  },

  serviceName: {
    color: LIGHT,
    fontSize: 14,
    fontWeight: '600',
  },

  serviceDetails: {
    color: MUTED,
    fontSize: 12,
  },

  warning: {
    color: '#FBBF24',
    fontSize: 11,
  },

  footer: {
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: '#303030',
    gap: 16,
  },

  counter: {
    color: GOLD,
    fontSize: 13,
    fontWeight: '600',
  },

  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 10,
  },

  cancelButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 5,
    paddingHorizontal: 18,
    paddingVertical: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },

  cancelText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
  },

  saveButton: {
    backgroundColor: GOLD,
    borderRadius: 5,
    paddingHorizontal: 18,
    paddingVertical: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },

  saveText: {
    color: DARK,
    fontSize: 11,
    fontWeight: '800',
  },

  disabled: {
    opacity: 0.4,
  },

  error: {
    color: '#F87171',
    fontSize: 13,
    lineHeight: 20,
  },

  loader: {
    marginVertical: 30,
  },
});
