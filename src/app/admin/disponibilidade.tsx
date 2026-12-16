import { router, useFocusEffect } from 'expo-router';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import ProfessionalAvatar from '@/components/professional-avatar';
import { DateTime } from 'luxon';

import {
  getBookingSettings,
  getBookingCategories,
  getBookingServices,
  getBookingProfessionals,
  getAvailableSlots,
} from '@/services/availability-api';

import type {
  AvailableSlot,
  BookingSettings,
  BookingCategory,
  BookingService,
  BookingProfessional,
} from '@/types/availability';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';
const DANGER = '#F87171';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

function formatDateInput(value: string): string {
  const digits = value
    .replace(/\D/g, '')
    .slice(0, 8);

  if (digits.length <= 4) return digits;

  if (digits.length <= 6) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }

  return (
    `${digits.slice(0, 4)}-` +
    `${digits.slice(4, 6)}-` +
    digits.slice(6)
  );
}

function formatTime(
  iso: string,
  timezone: string
): string {
  return DateTime.fromISO(iso, {
    setZone: true,
  })
    .setZone(timezone)
    .toFormat('HH:mm');
}

function formatDate(
  date: string,
  timezone: string
): string {
  return DateTime.fromISO(date, {
    zone: timezone,
  }).toFormat('dd/MM/yyyy');
}

function getErrorMessage(error: unknown): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }

  return 'Não foi possível concluir a operação.';
}

export default function AdminAvailabilityScreen() {
  const [settings, setSettings] =
    useState<BookingSettings | null>(null);

  const [categories, setCategories] =
    useState<BookingCategory[]>([]);

  const [services, setServices] =
    useState<BookingService[]>([]);

  const [professionals, setProfessionals] =
    useState<BookingProfessional[]>([]);

  const [slots, setSlots] =
    useState<AvailableSlot[]>([]);

  const [categoryId, setCategoryId] =
    useState('');

  const [serviceId, setServiceId] =
    useState('');

  const [professionalId, setProfessionalId] =
    useState('');

  const [date, setDate] = useState('');

  const [today, setToday] = useState('');
  const [maxDate, setMaxDate] = useState('');

  const [selectedSlot, setSelectedSlot] =
    useState<AvailableSlot | null>(null);

  const [loading, setLoading] = useState(true);

  const [loadingServices, setLoadingServices] =
    useState(false);

  const [
    loadingProfessionals,
    setLoadingProfessionals,
  ] = useState(false);

  const [consulting, setConsulting] =
    useState(false);

  const [consulted, setConsulted] =
    useState(false);

  const [error, setError] = useState('');

  const [reloadKey, setReloadKey] =
    useState(0);

  const requestId = useRef(0);

  const selectedService = services.find(
    (item) => item.id === serviceId
  );

  const selectedProfessional = professionals.find(
    (item) => item.id === professionalId
  );

  const timezone =
    settings?.timezone ?? 'America/Recife';

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      // Atualiza os dados sempre que a tela recebe foco.
      void reloadKey;

      Promise.all([
        getBookingSettings(),
        getBookingCategories(),
      ])
        .then(([settingsData, categoriesData]) => {
          if (!mounted) return;

          const currentDate = DateTime.now()
            .setZone(settingsData.timezone);

          const initialDate = currentDate
            .toFormat('yyyy-MM-dd');

          const finalDate = currentDate
            .plus({
              days: settingsData.max_advance_days,
            })
            .toFormat('yyyy-MM-dd');

          setSettings(settingsData);
          setCategories(categoriesData);

          setToday(initialDate);
          setMaxDate(finalDate);
          setDate(initialDate);

          setCategoryId('');
          setServiceId('');
          setProfessionalId('');

          setServices([]);
          setProfessionals([]);
          setSlots([]);
          setSelectedSlot(null);
          setConsulted(false);
          setConsulting(false);
          setLoadingServices(false);
          setLoadingProfessionals(false);
          setError('');
        })
        .catch((err) => {
          if (!mounted) return;

          setSettings(null);
          setError(getErrorMessage(err));
        })
        .finally(() => {
          if (mounted) setLoading(false);
        });

      return () => {
        mounted = false;
        requestId.current += 1;
      };
    }, [reloadKey])
  );

  useEffect(() => {
    if (!categoryId) return;

    let mounted = true;

    getBookingServices(categoryId)
      .then((data) => {
        if (!mounted) return;

        setServices(data);
      })
      .catch((err) => {
        if (!mounted) return;

        setError(getErrorMessage(err));
      })
      .finally(() => {
        if (mounted) setLoadingServices(false);
      });

    return () => {
      mounted = false;
    };
  }, [categoryId]);

  useEffect(() => {
    if (!serviceId) return;

    let mounted = true;

    getBookingProfessionals(serviceId)
      .then((data) => {
        if (!mounted) return;

        setProfessionals(data);
      })
      .catch((err) => {
        if (!mounted) return;

        setError(getErrorMessage(err));
      })
      .finally(() => {
        if (mounted) {
          setLoadingProfessionals(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [serviceId]);

  function clearResults() {
    requestId.current += 1;

    setSlots([]);
    setSelectedSlot(null);
    setConsulted(false);
    setConsulting(false);
    setError('');
  }

  function selectCategory(id: string) {
    if (id === categoryId) return;

    clearResults();

    setCategoryId(id);
    setServiceId('');
    setProfessionalId('');

    setServices([]);
    setProfessionals([]);

    setLoadingServices(true);
    setLoadingProfessionals(false);
  }

  function selectService(id: string) {
    if (id === serviceId) return;

    clearResults();

    setServiceId(id);
    setProfessionalId('');
    setProfessionals([]);
    setLoadingProfessionals(true);
  }

  function selectProfessional(id: string) {
    if (id === professionalId) return;

    clearResults();
    setProfessionalId(id);
  }

  function changeDate(value: string) {
    clearResults();
    setDate(formatDateInput(value));
  }

  function moveDate(days: number) {
    const current = DateTime.fromISO(date, {
      zone: timezone,
    });

    if (!current.isValid) return;

    const next = current
      .plus({ days })
      .toFormat('yyyy-MM-dd');

    if (next < today || next > maxDate) return;

    clearResults();
    setDate(next);
  }

  function retry() {
    clearResults();

    setLoading(true);
    setReloadKey((current) => current + 1);
  }

  async function handleConsult() {
    if (
      consulting ||
      !settings ||
      !serviceId ||
      !professionalId
    ) {
      return;
    }

    setError('');

    const parsedDate = DateTime.fromISO(date, {
      zone: settings.timezone,
    });

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !parsedDate.isValid ||
      parsedDate.toFormat('yyyy-MM-dd') !== date
    ) {
      setError('Informe uma data válida.');
      return;
    }

    const currentDate = DateTime.now()
      .setZone(settings.timezone);

    const currentToday =
      currentDate.toFormat('yyyy-MM-dd');

    const currentMaxDate = currentDate
      .plus({
        days: settings.max_advance_days,
      })
      .toFormat('yyyy-MM-dd');

    setToday(currentToday);
    setMaxDate(currentMaxDate);

    if (
      date < currentToday ||
      date > currentMaxDate
    ) {
      setError(
        'A data está fora do período permitido.'
      );

      return;
    }

    const currentRequest = ++requestId.current;

    setConsulting(true);
    setConsulted(false);
    setSlots([]);
    setSelectedSlot(null);

    try {
      const data = await getAvailableSlots({
        professionalId,
        serviceId,
        date,
      });

      if (
        currentRequest !== requestId.current
      ) {
        return;
      }

      setSlots(data);
      setConsulted(true);
    } catch (err) {
      if (
        currentRequest !== requestId.current
      ) {
        return;
      }

      setError(getErrorMessage(err));
    } finally {
      if (
        currentRequest === requestId.current
      ) {
        setConsulting(false);
      }
    }
  }

  const canConsult = Boolean(
    settings &&
    categoryId &&
    serviceId &&
    professionalId &&
    date &&
    !loading &&
    !loadingServices &&
    !loadingProfessionals &&
    !consulting
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.replace('/admin')}
        >
          <Text style={styles.logo}>
            BAR<Text style={styles.gold}>BER</Text>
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
          GESTÃO DE AGENDAMENTOS
        </Text>

        <Text style={styles.title}>
          Consultar disponibilidade
        </Text>

        <Text style={styles.description}>
          Consulte os horários disponíveis de
          acordo com os serviços, profissionais
          e regras do estabelecimento.
        </Text>

        {loading ? (
          <View style={styles.loader}>
            <ActivityIndicator
              color={GOLD}
              size="large"
            />

            <Text style={styles.muted}>
              Carregando configurações...
            </Text>
          </View>
        ) : !settings ? (
          <View style={styles.card}>
            <Text style={styles.error}>
              {error ||
                'Configurações não encontradas.'}
            </Text>

            <Pressable
              style={styles.secondaryButton}
              onPress={retry}
            >
              <Text style={styles.secondaryText}>
                TENTAR NOVAMENTE
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.eyebrow}>
                REGRAS DE AGENDAMENTO
              </Text>

              <View style={styles.stats}>
                <View style={styles.stat}>
                  <Text style={styles.muted}>
                    Espaçamento
                  </Text>

                  <Text style={styles.statValue}>
                    {settings.slot_interval_minutes}min
                  </Text>
                </View>

                <View style={styles.stat}>
                  <Text style={styles.muted}>
                    Antecedência máxima
                  </Text>

                  <Text style={styles.statValue}>
                    {settings.max_advance_days} dias
                  </Text>
                </View>

                <View style={styles.stat}>
                  <Text style={styles.muted}>
                    Antecedência mínima
                  </Text>

                  <Text style={styles.statValue}>
                    {settings.min_advance_minutes}min
                  </Text>
                </View>
              </View>

              <Text style={styles.muted}>
                Fuso horário: {settings.timezone}
              </Text>
            </View>

            {/* ETAPA 1: CATEGORIA */}

            <View style={styles.card}>
              <Text style={styles.eyebrow}>
                ETAPA 01
              </Text>

              <Text style={styles.sectionTitle}>
                Selecione uma categoria
              </Text>

              {categories.length === 0 ? (
                <Text style={styles.muted}>
                  Nenhuma categoria disponível.
                </Text>
              ) : (
                <View style={styles.options}>
                  {categories.map((category) => (
                    <Pressable
                      key={category.id}
                      style={[
                        styles.option,
                        categoryId === category.id &&
                          styles.selectedOption,
                      ]}
                      onPress={() =>
                        selectCategory(category.id)
                      }
                    >
                      <Text
                        style={[
                          styles.optionText,
                          categoryId === category.id &&
                            styles.selectedOptionText,
                        ]}
                      >
                        {category.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>

            {/* ETAPA 2: SERVIÇO */}

            {categoryId ? (
              <View style={styles.card}>
                <Text style={styles.eyebrow}>
                  ETAPA 02
                </Text>

                <Text style={styles.sectionTitle}>
                  Selecione um serviço
                </Text>

                {loadingServices ? (
                  <ActivityIndicator color={GOLD} />
                ) : services.length === 0 ? (
                  <Text style={styles.muted}>
                    Nenhum serviço disponível.
                  </Text>
                ) : (
                  services.map((service) => (
                    <Pressable
                      key={service.id}
                      style={[
                        styles.selectionCard,
                        serviceId === service.id &&
                          styles.selectedCard,
                      ]}
                      onPress={() =>
                        selectService(service.id)
                      }
                    >
                      <View style={styles.flex}>
                        <Text style={styles.itemTitle}>
                          {service.name}
                        </Text>

                        <Text style={styles.muted}>
                          {service.duration_minutes}
                          {' minutos'}
                        </Text>

                        {service.description ? (
                          <Text style={styles.muted}>
                            {service.description}
                          </Text>
                        ) : null}
                      </View>

                      <Text style={styles.price}>
                        {formatCurrency(service.price)}
                      </Text>
                    </Pressable>
                  ))
                )}
              </View>
            ) : null}

            {/* ETAPA 3: PROFISSIONAL */}

            {serviceId ? (
              <View style={styles.card}>
                <Text style={styles.eyebrow}>
                  ETAPA 03
                </Text>

                <Text style={styles.sectionTitle}>
                  Selecione um profissional
                </Text>

                {loadingProfessionals ? (
                  <ActivityIndicator color={GOLD} />
                ) : professionals.length === 0 ? (
                  <Text style={styles.muted}>
                    Nenhum profissional habilitado
                    para este serviço.
                  </Text>
                ) : (
                  professionals.map((professional) => (
                    <Pressable
                      key={professional.id}
                      style={[
                        styles.selectionCard,
                        professionalId ===
                          professional.id &&
                          styles.selectedCard,
                      ]}
                      onPress={() =>
                        selectProfessional(
                          professional.id
                        )
                      }
                    >                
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

                      <View style={styles.flex}>
                        <Text style={styles.itemTitle}>
                          {professional.name}
                        </Text>

                        <Text style={styles.muted}>
                          {professional.specialty}
                        </Text>
                      </View>

                      <Text style={styles.gold}>
                        {professionalId ===
                        professional.id
                          ? '✓'
                          : '○'}
                      </Text>
                    </Pressable>
                  ))
                )}
              </View>
            ) : null}

            {/* ETAPA 4: DATA */}

            {professionalId ? (
              <View style={styles.card}>
                <Text style={styles.eyebrow}>
                  ETAPA 04
                </Text>

                <Text style={styles.sectionTitle}>
                  Selecione uma data
                </Text>

                <View style={styles.dateRow}>
                  <Pressable
                    disabled={date <= today}
                    style={[
                      styles.dateButton,
                      date <= today &&
                        styles.disabled,
                    ]}
                    onPress={() => moveDate(-1)}
                  >
                    <Text style={styles.arrow}>
                      ‹
                    </Text>
                  </Pressable>

                  <TextInput
                    style={styles.dateInput}
                    value={date}
                    onChangeText={changeDate}
                    keyboardType="numeric"
                    maxLength={10}
                    placeholder="AAAA-MM-DD"
                    placeholderTextColor="#777777"
                  />

                  <Pressable
                    disabled={date >= maxDate}
                    style={[
                      styles.dateButton,
                      date >= maxDate &&
                        styles.disabled,
                    ]}
                    onPress={() => moveDate(1)}
                  >
                    <Text style={styles.arrow}>
                      ›
                    </Text>
                  </Pressable>
                </View>

                <Text style={styles.muted}>
                  Período permitido:{' '}
                  {formatDate(today, timezone)}
                  {' até '}
                  {formatDate(maxDate, timezone)}
                </Text>

                <Pressable
                  disabled={!canConsult}
                  style={[
                    styles.primaryButton,
                    !canConsult && styles.disabled,
                  ]}
                  onPress={() => void handleConsult()}
                >
                  {consulting ? (
                    <ActivityIndicator color={DARK} />
                  ) : (
                    <Text style={styles.primaryText}>
                      CONSULTAR HORÁRIOS
                    </Text>
                  )}
                </Pressable>
              </View>
            ) : null}

            {error ? (
              <View style={styles.card}>
                <Text style={styles.error}>
                  {error}
                </Text>

                <Pressable
                  style={styles.secondaryButton}
                  onPress={retry}
                >
                  <Text style={styles.secondaryText}>
                    RECARREGAR DADOS
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {/* RESULTADO DA CONSULTA */}

            {consulted && selectedService ? (
              <View style={styles.card}>
                <Text style={styles.eyebrow}>
                  RESULTADO DA CONSULTA
                </Text>

                <Text style={styles.sectionTitle}>
                  Horários disponíveis
                </Text>

                <Text style={styles.muted}>
                  {selectedProfessional?.name}
                  {' • '}
                  {formatDate(date, timezone)}
                </Text>

                <View style={styles.stats}>
                  <View style={styles.stat}>
                    <Text style={styles.muted}>
                      Horários
                    </Text>

                    <Text style={styles.statValue}>
                      {slots.length}
                    </Text>
                  </View>

                  <View style={styles.stat}>
                    <Text style={styles.muted}>
                      Duração
                    </Text>

                    <Text style={styles.statValue}>
                      {selectedService.duration_minutes}
                      min
                    </Text>
                  </View>

                  <View style={styles.stat}>
                    <Text style={styles.muted}>
                      Valor
                    </Text>

                    <Text style={styles.statValue}>
                      {formatCurrency(
                        selectedService.price
                      )}
                    </Text>
                  </View>
                </View>

                {slots.length === 0 ? (
                  <View style={styles.notice}>
                    <Text style={styles.itemTitle}>
                      Nenhum horário disponível
                    </Text>

                    <Text style={styles.muted}>
                      Tente selecionar outra data
                      ou outro profissional.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.slotsGrid}>
                    {slots.map((slot) => {
                      const selected =
                        selectedSlot?.starts_at ===
                        slot.starts_at;

                      return (
                        <Pressable
                          key={slot.starts_at}
                          style={[
                            styles.slot,
                            selected &&
                              styles.selectedSlot,
                          ]}
                          onPress={() =>
                            setSelectedSlot(slot)
                          }
                        >
                          <Text
                            style={[
                              styles.slotText,
                              selected &&
                                styles.selectedSlotText,
                            ]}
                          >
                            {formatTime(
                              slot.starts_at,
                              timezone
                            )}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}

                {selectedSlot ? (
                  <View style={styles.summary}>
                    <Text style={styles.eyebrow}>
                      HORÁRIO SELECIONADO
                    </Text>

                    <Text style={styles.summaryTime}>
                      {formatTime(
                        selectedSlot.starts_at,
                        timezone
                      )}
                      {' – '}
                      {formatTime(
                        selectedSlot.ends_at,
                        timezone
                      )}
                    </Text>

                    <Text style={styles.itemTitle}>
                      {selectedService.name}
                    </Text>

                    <Text style={styles.muted}>
                      {selectedProfessional?.name}
                    </Text>

                    <Text style={styles.price}>
                      {formatCurrency(
                        selectedService.price
                      )}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.notice}>
                  <Text style={styles.eyebrow}>
                    IMPORTANTE
                  </Text>

                  <Text style={styles.muted}>
                    Esta consulta não realiza
                    reservas. Os horários poderão
                    mudar caso as configurações
                    do estabelecimento sejam
                    atualizadas.
                  </Text>
                </View>
              </View>
            ) : null}
          </>
        )}
      </View>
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
    paddingHorizontal: 24,
    paddingVertical: 22,
    borderBottomWidth: 1,
    borderBottomColor: '#292929',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 15,
  },

  logo: {
    color: LIGHT,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 4,
  },

  gold: {
    color: GOLD,
  },

  backText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },

  content: {
    width: '100%',
    maxWidth: 1000,
    alignSelf: 'center',
    padding: 24,
    gap: 20,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
  },

  title: {
    color: LIGHT,
    fontSize: 34,
    fontWeight: '800',
  },

  description: {
    color: MUTED,
    fontSize: 14,
    lineHeight: 23,
  },

  card: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 10,
    padding: 20,
    gap: 16,
  },

  sectionTitle: {
    color: LIGHT,
    fontSize: 22,
    fontWeight: '700',
  },

  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  stat: {
    flexGrow: 1,
    flexBasis: 110,
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 6,
    padding: 14,
    gap: 8,
  },

  statValue: {
    color: GOLD,
    fontSize: 21,
    fontWeight: '800',
  },

  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  option: {
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    paddingHorizontal: 18,
    paddingVertical: 13,
  },

  selectedOption: {
    backgroundColor: GOLD,
    borderColor: GOLD,
  },

  optionText: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '600',
  },

  selectedOptionText: {
    color: DARK,
  },

  selectionCard: {
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#383838',
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },

  selectedCard: {
    borderColor: GOLD,
    backgroundColor: '#211D16',
  },

  flex: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  itemTitle: {
    color: LIGHT,
    fontSize: 16,
    fontWeight: '700',
  },

  price: {
    color: GOLD,
    fontSize: 16,
    fontWeight: '800',
  },

  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },

  avatarPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#29251D',
    borderWidth: 1,
    borderColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },

  initial: {
    color: GOLD,
    fontSize: 22,
    fontWeight: '800',
  },

  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  dateButton: {
    width: 46,
    height: 48,
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },

  arrow: {
    color: GOLD,
    fontSize: 30,
  },

  dateInput: {
    flex: 1,
    minWidth: 0,
    height: 48,
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    color: LIGHT,
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: 10,
  },

  primaryButton: {
    backgroundColor: GOLD,
    borderRadius: 6,
    minHeight: 48,
    padding: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },

  primaryText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center',
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
    padding: 14,
    alignItems: 'center',
  },

  secondaryText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },

  disabled: {
    opacity: 0.4,
  },

  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  slot: {
    flexBasis: 80,
    flexGrow: 1,
    maxWidth: 120,
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
  },

  selectedSlot: {
    backgroundColor: GOLD,
  },

  slotText: {
    color: GOLD,
    fontSize: 15,
    fontWeight: '700',
  },

  selectedSlotText: {
    color: DARK,
  },

  summary: {
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 8,
    padding: 20,
    gap: 10,
  },

  summaryTime: {
    color: GOLD,
    fontSize: 30,
    fontWeight: '800',
  },

  notice: {
    backgroundColor: '#211D16',
    borderWidth: 1,
    borderColor: '#50432C',
    borderRadius: 6,
    padding: 16,
    gap: 8,
  },

  muted: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 20,
  },

  error: {
    color: DANGER,
    fontSize: 13,
    lineHeight: 20,
  },

  loader: {
    padding: 40,
    alignItems: 'center',
    gap: 16,
  },
});