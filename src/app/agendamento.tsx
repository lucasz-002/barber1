import { router, Redirect } from 'expo-router';
import {
  useEffect,
  useRef,
  useState,
  type ComponentRef,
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

import { DateTime } from 'luxon';

import { useAuth } from '@/contexts/auth-context';

import {
  getBookingSettings,
  getBookingCategories,
  getBookingServices,
  getBookingProfessionals,
  getAvailableSlots,
} from '@/services/availability-api';

import {
  createAppointment,
} from '@/services/appointment-api';

import type {
  AvailableSlot,
  BookingCategory,
  BookingService,
  BookingProfessional,
  BookingSettings,
} from '@/types/availability';

import type {
  Appointment,
} from '@/types/appointment';

import {
  getBookingRequest,
  clearBookingRequest,
  readBookingRequest,
} from '@/utils/booking-request';
import { recoverBooking, discardPendingBooking } from '@/utils/recover-booking';
import BookingRecoveryCard from '@/components/booking-recovery-card';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

const STEPS = [
  'Serviço',
  'Equipe',
  'Data',
  'Horário',
  'Revisão',
];

function currency(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

function errorMessage(error: unknown) {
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

function formatDateInput(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 8);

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

export default function BookingScreen() {
  const { session, profile, loading: authLoading } =
    useAuth();

  const [step, setStep] = useState(0);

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

  const [categoryId, setCategoryId] = useState('');

  const [service, setService] =
    useState<BookingService | null>(null);

  const [professional, setProfessional] =
    useState<BookingProfessional | null>(null);

  const [selectedSlot, setSelectedSlot] =
    useState<AvailableSlot | null>(null);

  const [appointment, setAppointment] =
    useState<Appointment | null>(null);

  const [date, setDate] = useState('');
  const [today, setToday] = useState('');
  const [maxDate, setMaxDate] = useState('');

  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const requestLock = useRef(false);
  const saveLock = useRef(false);
  const [recoveryMessage, setRecoveryMessage] = useState('');
  const [pending, setPending] = useState(false);
  const timezone =
    settings?.timezone ?? 'America/Recife';

  useEffect(() => {
    let active = true;

    void reloadKey;

    Promise.all([
      getBookingSettings(),
      getBookingCategories(),
    ])
      .then(([config, items]) => {
        if (!active) return;

        const now = DateTime.now()
          .setZone(config.timezone);

        const initialDate =
          now.toFormat('yyyy-MM-dd');

        setSettings(config);
        setCategories(items);
        setToday(initialDate);
        setDate(initialDate);

        setMaxDate(
          now.plus({
            days: config.max_advance_days,
          }).toFormat('yyyy-MM-dd')
        );

        setError('');
      })
      .catch((err) => {
        if (active) setError(errorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  function goToStep(next: number) {
    setStep(next);
    setError('');

    scrollRef.current?.scrollTo({
      y: 0,
      animated: true,
    });
  }

  function formatTime(iso: string) {
    return DateTime.fromISO(iso, {
      setZone: true,
    })
      .setZone(timezone)
      .toFormat('HH:mm');
  }

  function formatDate(value: string) {
    return DateTime.fromISO(value, {
      zone: timezone,
    }).toFormat('dd/MM/yyyy');
  }

  async function selectCategory(id: string) {
    if (saveLock.current) return;
    if (requestLock.current) return;

    requestLock.current = true;

    setCategoryId(id);
    setService(null);
    setProfessional(null);
    setSelectedSlot(null);

    setServices([]);
    setProfessionals([]);
    setSlots([]);

    setError('');
    setBusy(true);

    try {
      const data = await getBookingServices(id);
      setServices(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      requestLock.current = false;
      setBusy(false);
    }
  }

  function selectService(item: BookingService) {
    if (saveLock.current) return;
    setService(item);
    setProfessional(null);
    setProfessionals([]);
    setSelectedSlot(null);
    setSlots([]);
    setError('');
  }

  async function loadProfessionals() {
    if (!service || requestLock.current) return;

    requestLock.current = true;

    setBusy(true);
    setError('');

    try {
      const data = await getBookingProfessionals(
        service.id
      );

      setProfessionals(data);

      if (
        professional &&
        !data.some((item) => item.id === professional.id)
      ) {
        setProfessional(null);
        setSelectedSlot(null);
      }

      goToStep(1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      requestLock.current = false;
      setBusy(false);
    }
  }

  function selectProfessional(
    item: BookingProfessional
  ) {
    if (saveLock.current) return;
    setProfessional(item);
    setSelectedSlot(null);
    setSlots([]);
    setError('');
  }

  function changeDate(value: string) {
    if (saveLock.current) return;
    setDate(formatDateInput(value));
    setSelectedSlot(null);
    setSlots([]);
    setError('');
  }

  function moveDate(days: number) {
    const parsed = DateTime.fromISO(date, {
      zone: timezone,
    });

    if (!parsed.isValid) return;

    const next = parsed
      .plus({ days })
      .toFormat('yyyy-MM-dd');

    if (next < today || next > maxDate) return;

    changeDate(next);
  }

  async function loadSlots() {
    if (
      !service ||
      !professional ||
      !settings ||
      requestLock.current
    ) {
      return;
    }

    const parsed = DateTime.fromISO(date, {
      zone: timezone,
    });

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !parsed.isValid ||
      parsed.toFormat('yyyy-MM-dd') !== date
    ) {
      setError('Informe uma data válida.');
      return;
    }

    const now = DateTime.now().setZone(timezone);

    const currentToday =
      now.toFormat('yyyy-MM-dd');

    const currentMaxDate = now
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
      setError('A data está fora do período permitido.');
      return;
    }

    requestLock.current = true;

    setBusy(true);
    setError('');
    setSlots([]);
    setSelectedSlot(null);

    try {
      const data = await getAvailableSlots({
        professionalId: professional.id,
        serviceId: service.id,
        date,
      });

      setSlots(data);
      goToStep(3);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      requestLock.current = false;
      setBusy(false);
    }
  }

  async function checkPendingBooking(discard = false) {
    if (saveLock.current || loading || requestLock.current || !session?.user.id) return;
    saveLock.current = true;
    setSaving(true);
    setRecoveryMessage('');
    try {
      const userId = session.user.id;
      const recovery = discard
        ? await discardPendingBooking(userId, 'client')
        : await recoverBooking(userId, 'client');
      setPending(recovery.status === 'pending');
      if (recovery.status === 'recovered') {
        setAppointment(recovery.appointment);
        goToStep(5);
        setError('');
        setRecoveryMessage('Reserva anterior localizada. Confira a situação na agenda.');
      } else if (recovery.status === 'pending') {
        setRecoveryMessage('Solicitação preservada. Consulte novamente ou confirme o descarte.');
      } else if (recovery.status === 'discarded' || discard) {
        setStep(0);
        setCategoryId('');
        setService(null);
        setProfessional(null);
        setServices([]);
        setProfessionals([]);
        setNotes('');
        setError('');
        setSettings(null);
        setLoading(true);
        setReloadKey(value => value + 1);
        setAppointment(null);
        setSlots([]);
        setSelectedSlot(null);
        goToStep(0);
        setRecoveryMessage('Solicitação encerrada. Selecione novamente os serviços e horários atualizados.');
      } else {
        setRecoveryMessage('Nenhuma solicitação pendente neste dispositivo.');
      }
    } catch {
      setRecoveryMessage('Não foi possível concluir a operação. Consulte novamente.');
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  async function confirmAppointment() {
    if (
      !service ||
      !professional ||
      !selectedSlot ||
      !session ||
      profile?.role !== 'client' ||
      pending ||
      saveLock.current
    ) {
      return;
    }

    saveLock.current = true;

    setSaving(true);
    setError('');

    try {
      if (!session?.user.id) throw new Error('Sessão não encontrada.');
      const userId = session.user.id;
      const payload = {
        professionalId: professional.id,
        serviceId: service.id,
        startsAt: selectedSlot.starts_at,
        expectedPrice: Number(service.price),
        expectedDurationMinutes: service.duration_minutes,
        clientNotes: notes.trim() || null,
      };
      const request = await getBookingRequest(userId, 'client', payload);
      const result = await createAppointment({
        ...payload,
        requestId: request.id,
      });
      setAppointment(result);
      goToStep(5);
      await clearBookingRequest(userId, 'client', request.id).catch(() => {});
    } catch (err) {
      if (session?.user.id) {
        try {
          const stored = await readBookingRequest(session.user.id, 'client');
          setPending(Boolean(stored));
          if (stored) setRecoveryMessage('Consulte ou descarte a solicitação anterior antes de confirmar novamente.');
        } catch {
          setRecoveryMessage('Não foi possível ler a solicitação local. Consulte novamente.');
        }
      }

      setError(
        `${errorMessage(err)} ` +
        'Consulte seus agendamentos antes de tentar novamente.'
      );
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  function handleContinue() {
    if (busy || saving) return;

    if (step === 0) {
      void loadProfessionals();
    } else if (step === 1 && professional) {
      goToStep(2);
    } else if (step === 2) {
      void loadSlots();
    } else if (step === 3 && selectedSlot) {
      goToStep(4);
    } else if (step === 4) {
      void confirmAppointment();
    }
  }

  const canContinue =
    !busy &&
    !saving &&
    (
      (step === 0 && service !== null) ||
      (step === 1 && professional !== null) ||
      (step === 2 && date.length === 10) ||
      (step === 3 && selectedSlot !== null) ||
      (step === 4 && selectedSlot !== null && !pending)
    );

  if (authLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator color={GOLD} size="large" />
      </View>
    );
  }

  if (!session) {
  return ( <Redirect href={{ pathname: '/login',
     params: { redirect: 'agendamento',
        },
      }}
    />
  );
}

  if (!profile || profile.role !== 'client') {
    return (
      <View style={styles.loader}>
        <Text style={styles.title}>
          Área de agendamento
        </Text>

        <Text style={styles.muted}>
          Entre com uma conta de cliente para
          realizar um agendamento.
        </Text>

        <Pressable
          style={styles.primaryButton}
          onPress={() => router.replace('/')}
        >
          <Text style={styles.primaryText}>
            VOLTAR AO INÍCIO
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Pressable
          disabled={saving}
          onPress={() => router.replace('/')}
        >
          <Text style={styles.logo}>
            BAR<Text style={styles.gold}>BER</Text>
          </Text>
        </Pressable>

        <Pressable
          disabled={saving}
          onPress={() => router.replace('/cliente')}
        >
          <Text style={styles.gold}>
            MINHA CONTA
          </Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <Text style={styles.eyebrow}>
          RESERVE SEU MOMENTO
        </Text>

        <Text style={styles.title}>
          Agende seu atendimento.
        </Text>

        <Text style={styles.muted}>
          Estilo, cuidado e personalidade
          em cada detalhe.
        </Text>

        {!appointment && (
          <BookingRecoveryCard
            busy={saving || loading || requestLock.current}
            pending={pending}
            message={recoveryMessage}
            onRecover={() => void checkPendingBooking()}
            onDiscard={() => void checkPendingBooking(true)}
          />
        )}

        {loading ? (
          <ActivityIndicator
            color={GOLD}
            size="large"
          />
        ) : !settings ? (
          <View style={styles.card}>
            <Text style={styles.error}>
              {error || 'Configurações indisponíveis.'}
            </Text>

            <Pressable
              style={styles.primaryButton}
              onPress={() => {
                setLoading(true);
                setReloadKey((value) => value + 1);
              }}
            >
              <Text style={styles.primaryText}>
                TENTAR NOVAMENTE
              </Text>
            </Pressable>
          </View>
        ) : pending ? (
          <View style={styles.card}>
            <Text style={styles.muted}>Resolva a solicitação pendente acima para continuar.</Text>
            {error ? <Text style={styles.error}>{error}</Text> : null}
          </View>
        ) : appointment ? (
          <View style={styles.card}>
            <Text style={styles.successIcon}>
              ✓
            </Text>

            <Text style={styles.sectionTitle}>
              {appointment.status === 'confirmed' ? 'Agendamento confirmado!' : 'Agendamento localizado'}
            </Text>

            <Text style={styles.muted}>
              Obrigado por escolher o BARBER.
            </Text>

            <Text style={styles.itemTitle}>
              {appointment.service_name}
            </Text>

            <Text style={styles.muted}>
              Profissional: {professional?.id === appointment.professional_id ? professional.name : 'Consulte seus agendamentos'}
            </Text>

            <Text style={styles.muted}>
              {DateTime.fromISO(
                appointment.starts_at,
                { setZone: true }
              )
                .setZone(timezone)
                .toFormat('dd/MM/yyyy')}
            </Text>

            <Text style={styles.price}>
              {formatTime(appointment.starts_at)}
              {' – '}
              {formatTime(appointment.ends_at)}
            </Text>

            <Text style={styles.price}>
              {currency(appointment.service_price)}
            </Text>

            <Text style={styles.muted}>
              Código da reserva: {appointment.id}
            </Text>

            <Pressable
              style={styles.primaryButton}
              onPress={() =>
                router.replace('/cliente')
              }
            >
              <Text style={styles.primaryText}>
                ACESSAR MINHA CONTA
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.progress}>
              {STEPS.map((label, index) => (
                <View
                  key={label}
                  style={styles.progressItem}
                >
                  <View
                    style={[
                      styles.progressBar,
                      index <= step &&
                        styles.progressActive,
                    ]}
                  />

                  <Text
                    style={[
                      styles.progressLabel,
                      index <= step && styles.gold,
                    ]}
                  >
                    {label}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.card}>
              <Text style={styles.eyebrow}>
                ETAPA {step + 1} DE 5
              </Text>

              {/* ETAPA 1: SERVIÇO */}

              {step === 0 && (
                <>
                  <Text style={styles.sectionTitle}>
                    Escolha seu serviço
                  </Text>

                  <View style={styles.options}>
                    {categories.map((category) => (
                      <Pressable
                        key={category.id}
                        disabled={busy}
                        style={[
                          styles.option,
                          categoryId === category.id &&
                            styles.selected,
                        ]}
                        onPress={() =>
                          void selectCategory(category.id)
                        }
                      >
                        <Text style={styles.itemTitle}>
                          {category.name}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  {!categories.length && (
                    <Text style={styles.muted}>
                      Nenhuma categoria disponível.
                    </Text>
                  )}

                  {services.map((item) => (
                    <Pressable
                      key={item.id}
                      disabled={busy}
                      style={[
                        styles.selectionCard,
                        service?.id === item.id &&
                          styles.selected,
                      ]}
                      onPress={() =>
                        selectService(item)
                      }
                    >
                      <View style={styles.flex}>
                        <Text style={styles.itemTitle}>
                          {item.name}
                        </Text>

                        <Text style={styles.muted}>
                          {item.duration_minutes} minutos
                        </Text>

                        {item.description ? (
                          <Text style={styles.muted}>
                            {item.description}
                          </Text>
                        ) : null}
                      </View>

                      <Text style={styles.price}>
                        {currency(item.price)}
                      </Text>
                    </Pressable>
                  ))}

                  {categoryId &&
                  !busy &&
                  !services.length ? (
                    <Text style={styles.muted}>
                      Nenhum serviço disponível.
                    </Text>
                  ) : null}
                </>
              )}

              {/* ETAPA 2: PROFISSIONAL */}

              {step === 1 && (
                <>
                  <Text style={styles.sectionTitle}>
                    Escolha seu profissional
                  </Text>

                  {professionals.map((item) => (
                    <Pressable
                      key={item.id}
                      style={[
                        styles.selectionCard,
                        professional?.id === item.id &&
                          styles.selected,
                      ]}
                      onPress={() =>
                        selectProfessional(item)
                      }
                    >
                      <View style={styles.avatar}>
                        <Text style={styles.initial}>
                          {item.name.charAt(0)}
                        </Text>
                      </View>

                      <View style={styles.flex}>
                        <Text style={styles.itemTitle}>
                          {item.name}
                        </Text>

                        <Text style={styles.muted}>
                          {item.specialty}
                        </Text>
                      </View>
                    </Pressable>
                  ))}

                  {!professionals.length && (
                    <Text style={styles.muted}>
                      Nenhum profissional habilitado
                      para este serviço.
                    </Text>
                  )}
                </>
              )}

              {/* ETAPA 3: DATA */}

              {step === 2 && (
                <>
                  <Text style={styles.sectionTitle}>
                    Escolha a data
                  </Text>

                  <View style={styles.dateRow}>
                    <Pressable
                      disabled={busy || date <= today}
                      style={styles.dateButton}
                      onPress={() => moveDate(-1)}
                    >
                      <Text style={styles.arrow}>‹</Text>
                    </Pressable>

                    <TextInput
                      style={[
                        styles.input,
                        styles.flex,
                      ]}
                      value={date}
                      editable={!busy}
                      onChangeText={changeDate}
                      keyboardType="numeric"
                      maxLength={10}
                      placeholder="AAAA-MM-DD"
                      placeholderTextColor="#777777"
                    />

                    <Pressable
                      disabled={busy || date >= maxDate}
                      style={styles.dateButton}
                      onPress={() => moveDate(1)}
                    >
                      <Text style={styles.arrow}>›</Text>
                    </Pressable>
                  </View>

                  <Text style={styles.muted}>
                    Período permitido:{' '}
                    {formatDate(today)}
                    {' até '}
                    {formatDate(maxDate)}
                  </Text>
                </>
              )}

              {/* ETAPA 4: HORÁRIO */}

              {step === 3 && (
                <>
                  <Text style={styles.sectionTitle}>
                    Escolha seu horário
                  </Text>

                  <Text style={styles.muted}>
                    {formatDate(date)}
                    {' • '}
                    {professional?.name}
                  </Text>

                  {!slots.length ? (
                    <Text style={styles.muted}>
                      Nenhum horário disponível.
                      Escolha outra data ou profissional.
                    </Text>
                  ) : (
                    <View style={styles.options}>
                      {slots.map((item) => {
                        const selected =
                          selectedSlot?.starts_at ===
                          item.starts_at;

                        return (
                          <Pressable
                            key={item.starts_at}
                            style={[
                              styles.slot,
                              selected &&
                                styles.selectedSlot,
                            ]}
                            onPress={() =>
                              !saveLock.current && setSelectedSlot(item)
                            }
                          >
                            <Text
                              style={[
                                styles.slotText,
                                selected &&
                                  styles.primaryText,
                              ]}
                            >
                              {formatTime(item.starts_at)}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </>
              )}

              {/* ETAPA 5: REVISÃO */}

              {step === 4 && (
                <>
                  <Text style={styles.sectionTitle}>
                    Revise seu agendamento
                  </Text>

                  <Text style={styles.muted}>
                    Confira os dados do atendimento
                    antes de confirmar.
                  </Text>

                  <Text style={styles.itemTitle}>
                    Observações opcionais
                  </Text>

                  <TextInput
                    style={[
                      styles.input,
                      styles.textArea,
                    ]}
                    value={notes}
                    onChangeText={setNotes}
                    editable={!saving}
                    multiline
                    maxLength={1000}
                    placeholder="Alguma preferência?"
                    placeholderTextColor="#777777"
                  />

                  <Text style={styles.muted}>
                    {notes.length}/1000 caracteres
                  </Text>

                  <Text style={styles.muted}>
                    A disponibilidade será validada
                    novamente na confirmação.
                  </Text>
                </>
              )}

              {busy && (
                <ActivityIndicator color={GOLD} />
              )}
            </View>

            {/* RESUMO */}

            {service && (
              <View style={styles.card}>
                <Text style={styles.eyebrow}>
                  RESUMO DO ATENDIMENTO
                </Text>

                <View style={styles.summaryRow}>
                  <View style={styles.flex}>
                    <Text style={styles.itemTitle}>
                      {service.name}
                    </Text>

                    <Text style={styles.muted}>
                      {service.duration_minutes} minutos
                    </Text>
                  </View>

                  <Text style={styles.price}>
                    {currency(service.price)}
                  </Text>
                </View>

                {professional && (
                  <Text style={styles.muted}>
                    Profissional: {professional.name}
                  </Text>
                )}

                {step >= 3 && (
                  <Text style={styles.muted}>
                    Data: {formatDate(date)}
                  </Text>
                )}

                {selectedSlot && (
                  <Text style={styles.price}>
                    {formatTime(selectedSlot.starts_at)}
                    {' – '}
                    {formatTime(selectedSlot.ends_at)}
                  </Text>
                )}
              </View>
            )}

            {error ? (
              <View style={styles.card}>
                <Text style={styles.error}>
                  {error}
                </Text>

                {step === 4 && (
                  <Pressable
                    style={styles.secondaryButton}
                    onPress={() =>
                      router.replace('/cliente')
                    }
                  >
                    <Text style={styles.gold}>
                      ACESSAR MINHA CONTA
                    </Text>
                  </Pressable>
                )}
              </View>
            ) : null}

            {/* NAVEGAÇÃO */}

            <View style={styles.actions}>
              {step > 0 && (
                <Pressable
                  disabled={busy || saving}
                  style={[
                    styles.secondaryButton,
                    (busy || saving) &&
                      styles.disabled,
                  ]}
                  onPress={() =>
                    goToStep(step - 1)
                  }
                >
                  <Text style={styles.gold}>
                    VOLTAR
                  </Text>
                </Pressable>
              )}

              <Pressable
                disabled={!canContinue}
                style={[
                  styles.primaryButton,
                  styles.flex,
                  !canContinue && styles.disabled,
                ]}
                onPress={handleContinue}
              >
                {saving ? (
                  <ActivityIndicator color={DARK} />
                ) : (
                  <Text style={styles.primaryText}>
                    {step === 4
                      ? 'CONFIRMAR AGENDAMENTO'
                      : step === 2
                        ? 'CONSULTAR HORÁRIOS'
                        : 'CONTINUAR'}
                  </Text>
                )}
              </Pressable>
            </View>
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
    padding: 24,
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
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 4,
  },

  gold: {
    color: GOLD,
  },

  content: {
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
    padding: 24,
    gap: 20,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
  },

  title: {
    color: LIGHT,
    fontSize: 36,
    fontWeight: '800',
  },

  muted: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 21,
  },

  progress: {
    flexDirection: 'row',
    gap: 6,
  },

  progressItem: {
    flex: 1,
    gap: 8,
  },

  progressBar: {
    height: 4,
    backgroundColor: '#333333',
    borderRadius: 4,
  },

  progressActive: {
    backgroundColor: GOLD,
  },

  progressLabel: {
    color: MUTED,
    fontSize: 10,
    textAlign: 'center',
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
    fontSize: 23,
    fontWeight: '700',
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
    padding: 14,
  },

  selected: {
    backgroundColor: '#29251D',
    borderColor: GOLD,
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

  flex: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  itemTitle: {
    color: LIGHT,
    fontSize: 15,
    fontWeight: '700',
  },

  price: {
    color: GOLD,
    fontSize: 18,
    fontWeight: '800',
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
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
    width: 44,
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

  input: {
    minHeight: 48,
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    color: LIGHT,
    fontSize: 15,
    padding: 12,
  },

  textArea: {
    minHeight: 110,
    textAlignVertical: 'top',
  },

  slot: {
    flexBasis: 75,
    flexGrow: 1,
    maxWidth: 120,
    borderWidth: 1,
    borderColor: GOLD,
    backgroundColor: DARK,
    borderRadius: 6,
    padding: 14,
    alignItems: 'center',
  },

  selectedSlot: {
    backgroundColor: GOLD,
  },

  slotText: {
    color: GOLD,
    fontSize: 14,
    fontWeight: '700',
  },

  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  actions: {
    flexDirection: 'row',
    gap: 12,
  },

  primaryButton: {
    backgroundColor: GOLD,
    borderRadius: 6,
    padding: 16,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },

  primaryText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },

  disabled: {
    opacity: 0.4,
  },

  error: {
    color: '#F87171',
    fontSize: 13,
    lineHeight: 21,
  },

  successIcon: {
    color: GOLD,
    fontSize: 48,
    textAlign: 'center',
  },

  loader: {
    flex: 1,
    backgroundColor: DARK,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 20,
  },
});