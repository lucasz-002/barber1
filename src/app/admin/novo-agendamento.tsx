import { router } from 'expo-router';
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

import CustomerSelector
  from '@/components/customer-selector';

import {
  getBookingSettings,
  getBookingCategories,
  getBookingServices,
  getBookingProfessionals,
  getAvailableSlots,
} from '@/services/availability-api';

import {
  createAdminAppointment,
} from '@/services/admin-appointments-api';

import type {
  Customer,
} from '@/types/customer';

import type {
  Appointment,
} from '@/types/appointment';

import type {
  AvailableSlot,
  BookingSettings,
  BookingCategory,
  BookingService,
  BookingProfessional,
} from '@/types/availability';

import { useAuth } from '@/contexts/auth-context';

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
  'Cliente',
  'Serviço',
  'Profissional',
  'Horário',
  'Revisão',
];

function formatCurrency(value: number) {
  return Number(value).toLocaleString(
    'pt-BR',
    {
      style: 'currency',
      currency: 'BRL',
    }
  );
}

function getErrorMessage(error: unknown) {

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

export default function AdminNewAppointmentScreen() {

  const scrollRef =
    useRef<ComponentRef<typeof ScrollView>>(null);

  const saveLock = useRef(false);
  const [recoveryMessage, setRecoveryMessage] = useState('');
  const [pending, setPending] = useState(false);
  const slotRequest = useRef(0);
  const { session } = useAuth();
  const [step, setStep] =
    useState(0);

  const [customer, setCustomer] =
    useState<Customer | null>(null);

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

  const [service, setService] =
    useState<BookingService | null>(null);

  const [professional, setProfessional] =
    useState<BookingProfessional | null>(null);

  const [date, setDate] =
    useState('');

  const [selectedSlot, setSelectedSlot] =
    useState<AvailableSlot | null>(null);

  const [searchedDate, setSearchedDate] =
    useState('');

  const [notes, setNotes] =
    useState('');

  const [loading, setLoading] =
    useState(true);

  const [loadingServices, setLoadingServices] =
    useState(false);

  const [
    loadingProfessionals,
    setLoadingProfessionals,
  ] = useState(false);

  const [loadingSlots, setLoadingSlots] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [initialError, setInitialError] =
    useState('');

  const [error, setError] =
    useState('');

  const [reloadKey, setReloadKey] =
    useState(0);

  const [serviceReloadKey, setServiceReloadKey] =
    useState(0);

  const [
    professionalReloadKey,
    setProfessionalReloadKey,
  ] = useState(0);

  const [confirmed, setConfirmed] =
    useState<Appointment | null>(null);

  const timezone =
    settings?.timezone ?? 'America/Recife';

  const serviceId = service?.id ?? '';

  // Carregar configurações e categorias.

  useEffect(() => {

    let active = true;

    void reloadKey;

    Promise.all([
      getBookingSettings(),
      getBookingCategories(),
    ])

      .then(([bookingSettings, bookingCategories]) => {

        if (!active) return;

        setSettings(bookingSettings);
        setCategories(bookingCategories);

        setDate(
          DateTime.now()
            .setZone(bookingSettings.timezone)
            .toFormat('yyyy-MM-dd')
        );

        setInitialError('');

      })

      .catch((err) => {

        if (!active) return;

        setInitialError(getErrorMessage(err));

      })

      .finally(() => {

        if (active) {
          setLoading(false);
        }

      });

    return () => {
      active = false;
    };

  }, [reloadKey]);

  // Carregar serviços da categoria.

  useEffect(() => {

    if (!categoryId) return;

    let active = true;

    void serviceReloadKey;

    getBookingServices(categoryId)

      .then((data) => {

        if (!active) return;

        setServices(data);

      })

      .catch((err) => {

        if (!active) return;

        setServices([]);
        setError(getErrorMessage(err));

      })

      .finally(() => {

        if (active) {
          setLoadingServices(false);
        }

      });

    return () => {
      active = false;
    };

  }, [categoryId, serviceReloadKey]);

  // Carregar profissionais habilitados.

  useEffect(() => {

    if (!serviceId) return;

    let active = true;

    void professionalReloadKey;

    getBookingProfessionals(serviceId)

      .then((data) => {

        if (!active) return;

        setProfessionals(data);

      })

      .catch((err) => {

        if (!active) return;

        setProfessionals([]);
        setError(getErrorMessage(err));

      })

      .finally(() => {

        if (active) {
          setLoadingProfessionals(false);
        }

      });

    return () => {
      active = false;
    };

  }, [serviceId, professionalReloadKey]);

  function scrollToTop() {

    scrollRef.current?.scrollTo({
      y: 0,
      animated: true,
    });

  }

  function formatDateTime(value: string) {

    return DateTime.fromISO(value, {
      setZone: true,
    })
      .setZone(timezone)
      .toFormat("dd/MM/yyyy 'às' HH:mm");

  }

  function formatTime(value: string) {

    return DateTime.fromISO(value, {
      setZone: true,
    })
      .setZone(timezone)
      .toFormat('HH:mm');

  }

  function clearSlots() {

    slotRequest.current += 1;

    setSlots([]);
    setSelectedSlot(null);
    setSearchedDate('');
    setLoadingSlots(false);

  }

  function selectCategory(id: string) {

    if (categoryId === id || saving) {
      return;
    }

    setCategoryId(id);

    setServices([]);
    setService(null);

    setProfessionals([]);
    setProfessional(null);

    setLoadingServices(true);
    setLoadingProfessionals(false);

    setError('');

    clearSlots();

  }

  function selectService(item: BookingService) {

    if (service?.id === item.id || saving) {
      return;
    }

    setService(item);

    setProfessional(null);
    setProfessionals([]);

    setLoadingProfessionals(true);

    setError('');

    clearSlots();

  }

  function selectProfessional(
    item: BookingProfessional
  ) {

    if (professional?.id === item.id || saving) {
      return;
    }

    setProfessional(item);

    setError('');

    clearSlots();

  }

  function changeDate(value: string) {

    if (saving) return;

    setDate(value);
    setError('');

    clearSlots();

  }

  function moveDate(direction: number) {

    const current = DateTime.fromFormat(
      date,
      'yyyy-MM-dd',
      { zone: timezone }
    );

    if (!current.isValid) return;

    const next = current.plus({
      days: direction,
    });

    const today = DateTime.now()
      .setZone(timezone)
      .startOf('day');

    const maximum = today.plus({
      days: settings?.max_advance_days ?? 60,
    });

    if (
      next.toMillis() < today.toMillis() ||
      next.toMillis() > maximum.toMillis()
    ) {
      return;
    }

    changeDate(
      next.toFormat('yyyy-MM-dd')
    );

  }

  function validateDate() {

    if (!settings) {

      return 'Configurações indisponíveis.';

    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {

      return 'Informe a data no formato AAAA-MM-DD.';

    }

    const selected = DateTime.fromFormat(
      date,
      'yyyy-MM-dd',
      { zone: timezone }
    );

    if (!selected.isValid) {

      return 'Informe uma data válida.';

    }

    const today = DateTime.now()
      .setZone(timezone)
      .startOf('day');

    const maximum = today.plus({
      days: settings.max_advance_days,
    });

    if (
      selected.toMillis() <
      today.toMillis()
    ) {

      return 'Não é possível reservar uma data passada.';

    }

    if (
      selected.toMillis() >
      maximum.toMillis()
    ) {

      return (
        'O agendamento deve respeitar o limite de ' +
        `${settings.max_advance_days} dias.`
      );

    }

    return '';

  }

  async function searchAvailableSlots() {

    if (
      !professional ||
      !service ||
      saving
    ) {
      return;
    }

    const dateError = validateDate();

    if (dateError) {

      setError(dateError);
      return;

    }

    const requestId =
      ++slotRequest.current;

    setLoadingSlots(true);
    setError('');
    setSlots([]);
    setSelectedSlot(null);
    setSearchedDate('');

    try {

      const data = await getAvailableSlots({
        professionalId: professional.id,
        serviceId: service.id,
        date,
      });

      if (
        requestId !== slotRequest.current
      ) {
        return;
      }

      setSlots(data);
      setSearchedDate(date);

    } catch (err) {

      if (
        requestId === slotRequest.current
      ) {

        setError(getErrorMessage(err));

      }

    } finally {

      if (
        requestId === slotRequest.current
      ) {

        setLoadingSlots(false);

      }

    }

  }

  function canContinue() {

    if (saving || loading) {
      return false;
    }

    switch (step) {

      case 0:
        return Boolean(customer?.active);

      case 1:
        return Boolean(
          categoryId &&
          service &&
          !loadingServices
        );

      case 2:
        return Boolean(
          professional &&
          !loadingProfessionals
        );

      case 3:
        return Boolean(
          selectedSlot &&
          searchedDate === date &&
          !loadingSlots
        );

      default:
        return false;

    }

  }

  function nextStep() {

    if (!canContinue()) return;

    setError('');

    setStep((current) =>
      Math.min(current + 1, 4)
    );

    scrollToTop();

  }

  function previousStep() {

    if (saving || saveLock.current) {
      return;
    }

    setError('');

    setStep((current) =>
      Math.max(current - 1, 0)
    );

    scrollToTop();

  }

  async function checkPendingBooking(discard = false) {
    if (saveLock.current || loading || loadingServices || loadingProfessionals || loadingSlots || !session?.user.id) return;
    saveLock.current = true;
    setSaving(true);
    setRecoveryMessage('');
    try {
      const userId = session.user.id;
      const recovery = discard
        ? await discardPendingBooking(userId, 'admin')
        : await recoverBooking(userId, 'admin');
      setPending(recovery.status === 'pending');
      if (recovery.status === 'recovered') {
        setConfirmed(recovery.appointment);
        scrollToTop();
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
        setCustomer(null);
        setConfirmed(null);
        clearSlots();
        setLoadingServices(false);
        setLoadingProfessionals(false);
        setInitialError('');
        scrollToTop();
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

    if (saveLock.current || pending) return;

    if (
      !customer ||
      !customer.active ||
      !service ||
      !professional ||
      !selectedSlot ||
      searchedDate !== date
    ) {

      setError(
        'Revise os dados do agendamento.'
      );

      return;

    }

    const dateError = validateDate();

    if (dateError) {

      setError(dateError);
      return;

    }

    if (notes.trim().length > 1000) {

      setError(
        'As observações devem possuir até 1000 caracteres.'
      );

      return;

    }

    saveLock.current = true;

    setSaving(true);
    setError('');

    try {
      if (!session?.user.id) throw new Error('Sessão não encontrada.');
      const userId = session.user.id;
      const payload = {
        customerId: customer.id,
        professionalId: professional.id,
        serviceId: service.id,
        startsAt: selectedSlot.starts_at,
        expectedPrice: Number(service.price),
        expectedDurationMinutes: service.duration_minutes,
        clientNotes: notes.trim() || null,
      };
      const request = await getBookingRequest(userId, 'admin', payload);
      const appointment = await createAdminAppointment({
        ...payload,
        requestId: request.id,
      });
      setConfirmed(appointment);
      await clearBookingRequest(userId, 'admin', request.id).catch(() => {});
      scrollToTop();
    } catch (err) {
      if (session?.user.id) {
        try {
          const stored = await readBookingRequest(session.user.id, 'admin');
          setPending(Boolean(stored));
          if (stored) setRecoveryMessage('Consulte ou descarte a solicitação anterior antes de confirmar novamente.');
        } catch {
          setRecoveryMessage('Não foi possível ler a solicitação local. Consulte novamente.');
        }
      }


      setError(
        `${getErrorMessage(err)} ` +
        'Confira a agenda antes de tentar novamente.'
      );

    } finally {

      saveLock.current = false;

      setSaving(false);

    }

  }

  function resetBooking() {

    if (saving) return;
    setConfirmed(null);
    setStep(0);

    setCustomer(null);

    setCategoryId('');
    setService(null);
    setProfessional(null);

    setServices([]);
    setProfessionals([]);

    setLoadingServices(false);
    setLoadingProfessionals(false);

    setNotes('');
    setError('');

    setDate(
      DateTime.now()
        .setZone(timezone)
        .toFormat('yyyy-MM-dd')
    );

    clearSlots();

    scrollToTop();

  }

  function renderSummary() {

    const items = [
      {
        label: 'Cliente',
        value: customer?.full_name ?? '',
      },
      {
        label: 'Telefone',
        value: customer?.phone ??
          'Não informado',
      },
      {
        label: 'Tipo de cliente',
        value: customer?.profile_id
          ? 'Com conta'
          : 'Sem conta',
      },
      {
        label: 'Serviço',
        value: service?.name ?? '',
      },
      {
        label: 'Profissional',
        value: professional?.name ?? '',
      },
      {
        label: 'Início',
        value: selectedSlot
          ? formatDateTime(
            selectedSlot.starts_at
          )
          : '',
      },
      {
        label: 'Término',
        value: selectedSlot
          ? formatDateTime(
            selectedSlot.ends_at
          )
          : '',
      },
      {
        label: 'Duração',
        value:
          `${service?.duration_minutes ?? 0} minutos`,
      },
    ];

    return (
      <View style={styles.card}>

        {items.map((item) => (
          <View
            key={item.label}
            style={styles.summaryItem}
          >

            <Text style={styles.muted}>
              {item.label}
            </Text>

            <Text style={styles.itemTitle}>
              {item.value}
            </Text>

          </View>
        ))}

        <View style={styles.divider} />

        <Text style={styles.muted}>
          Valor previsto
        </Text>

        <Text style={styles.total}>
          {formatCurrency(
            service?.price ?? 0
          )}
        </Text>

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

      {/* CABEÇALHO */}

      <View style={styles.header}>

        <Pressable
          disabled={saving}
          onPress={() =>
            router.replace('/admin')
          }
        >
          <Text style={styles.logo}>
            BARBER
            <Text style={styles.gold}>.</Text>
          </Text>
        </Pressable>

        <Pressable
          disabled={saving}
          onPress={() =>
            router.replace('/admin/agendamentos')
          }
        >
          <Text style={styles.link}>
            VOLTAR À AGENDA
          </Text>
        </Pressable>

      </View>

      <View style={styles.content}>

        <Text style={styles.eyebrow}>
          GESTÃO DE AGENDAMENTOS
        </Text>

        <Text style={styles.title}>
          Novo agendamento
        </Text>

        <Text style={styles.description}>
          Realize uma reserva em nome
          de um cliente do estabelecimento.
        </Text>

        {!confirmed && (
          <BookingRecoveryCard
            busy={saving || loading || loadingServices || loadingProfessionals || loadingSlots}
            pending={pending}
            message={recoveryMessage}
            onRecover={() => void checkPendingBooking()}
            onDiscard={() => void checkPendingBooking(true)}
          />
        )}

        {loading ? (
          <View style={styles.loadingBox}>

            <ActivityIndicator
              color={GOLD}
              size="large"
            />

            <Text style={styles.muted}>
              Carregando configurações...
            </Text>

          </View>
        ) : initialError ? (
          <View style={styles.card}>

            <Text style={styles.error}>
              {initialError}
            </Text>

            <Pressable
              style={styles.primaryButton}
              onPress={() => {

                setLoading(true);
                setInitialError('');

                setReloadKey(
                  (value) => value + 1
                );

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
        ) : confirmed ? (

          /* RESERVA CONFIRMADA */

          <View style={styles.card}>

            <View style={styles.successIcon}>
              <Text style={styles.successCheck}>
                ✓
              </Text>
            </View>

            <Text style={styles.successTitle}>
              {confirmed.status === 'confirmed' ? 'Agendamento confirmado!' : 'Agendamento localizado'}
            </Text>

            <Text style={styles.description}>
              A reserva foi registrada
              na agenda do estabelecimento.
            </Text>

            <View style={styles.divider} />

            <Text style={styles.muted}>
              Cliente
            </Text>

            <Text style={styles.itemTitle}>
              {customer?.id === confirmed.customer_id ? customer.full_name : 'Consulte a agenda'}
            </Text>

            <Text style={styles.muted}>
              Serviço
            </Text>

            <Text style={styles.itemTitle}>
              {confirmed.service_name}
            </Text>

            <Text style={styles.muted}>
              Profissional
            </Text>

            <Text style={styles.itemTitle}>
              {professional?.id === confirmed.professional_id ? professional.name : 'Consulte a agenda'}
            </Text>

            <Text style={styles.muted}>
              Início
            </Text>

            <Text style={styles.itemTitle}>
              {formatDateTime(
                confirmed.starts_at
              )}
            </Text>

            <Text style={styles.muted}>
              Término
            </Text>

            <Text style={styles.itemTitle}>
              {formatDateTime(
                confirmed.ends_at
              )}
            </Text>

            <Text style={styles.muted}>
              Valor registrado
            </Text>

            <Text style={styles.total}>
              {formatCurrency(
                confirmed.service_price
              )}
            </Text>

            <Text style={styles.muted}>
              Código da reserva
            </Text>

            <Text
              selectable
              style={styles.code}
            >
              {confirmed.id}
            </Text>

            <Pressable
              style={styles.primaryButton}
              onPress={() =>
                router.replace(
                  '/admin/agendamentos'
                )
              }
            >
              <Text style={styles.primaryText}>
                IR PARA A AGENDA
              </Text>
            </Pressable>

            <Pressable
              style={styles.outlineButton}
              onPress={resetBooking}
            >
              <Text style={styles.outlineText}>
                CRIAR OUTRO AGENDAMENTO
              </Text>
            </Pressable>

          </View>

        ) : (
          <>

            {/* INDICADOR DE ETAPAS */}

            <View style={styles.card}>

              <Text style={styles.eyebrow}>
                ETAPA {step + 1} DE 5
              </Text>

              <View style={styles.progressRow}>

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
                        index <= step &&
                          styles.gold,
                      ]}
                    >
                      {label}
                    </Text>

                  </View>
                ))}

              </View>

            </View>

            {/* ETAPA 1: CLIENTE */}

            {step === 0 && (
              <CustomerSelector
                selectedCustomer={customer}
                onSelect={(item) => { if (!saveLock.current) setCustomer(item); }}
              />
            )}

            {/* ETAPA 2: SERVIÇO */}

            {step === 1 && (
              <>

                <Text style={styles.sectionTitle}>
                  Selecionar serviço
                </Text>

                <Text style={styles.muted}>
                  Escolha uma categoria.
                </Text>

                <View style={styles.chipRow}>

                  {categories.map((category) => (
                    <Pressable
                      key={category.id}
                      style={[
                        styles.chip,
                        categoryId === category.id &&
                          styles.selected,
                      ]}
                      onPress={() =>
                        selectCategory(category.id)
                      }
                    >
                      <Text style={styles.chipText}>
                        {category.name}
                      </Text>
                    </Pressable>
                  ))}

                </View>

                {categories.length === 0 && (
                  <Text style={styles.muted}>
                    Nenhuma categoria disponível.
                  </Text>
                )}

                {loadingServices ? (
                  <ActivityIndicator
                    color={GOLD}
                  />
                ) : categoryId ? (
                  <>

                    {services.map((item) => (
                      <Pressable
                        key={item.id}
                        style={[
                          styles.optionCard,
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
                          {formatCurrency(item.price)}
                        </Text>

                      </Pressable>
                    ))}

                    {services.length === 0 && (
                      <View style={styles.card}>

                        <Text style={styles.muted}>
                          Nenhum serviço disponível
                          nesta categoria.
                        </Text>

                        <Pressable
                          style={styles.outlineButton}
                          onPress={() => {

                            setLoadingServices(true);
                            setError('');

                            setServiceReloadKey(
                              (value) => value + 1
                            );

                          }}
                        >
                          <Text style={styles.outlineText}>
                            ATUALIZAR SERVIÇOS
                          </Text>
                        </Pressable>

                      </View>
                    )}

                  </>
                ) : null}

              </>
            )}

            {/* ETAPA 3: PROFISSIONAL */}

            {step === 2 && (
              <>

                <Text style={styles.sectionTitle}>
                  Selecionar profissional
                </Text>

                <Text style={styles.muted}>
                  Profissionais habilitados
                  para {service?.name}.
                </Text>

                {loadingProfessionals ? (
                  <ActivityIndicator
                    color={GOLD}
                  />
                ) : (
                  <>

                    {professionals.map((item) => (
                      <Pressable
                        key={item.id}
                        style={[
                          styles.optionCard,
                          professional?.id === item.id &&
                            styles.selected,
                        ]}
                        onPress={() =>
                          selectProfessional(item)
                        }
                      >

                        <View style={styles.avatar}>

                          <Text style={styles.avatarText}>
                            {item.name
                              .charAt(0)
                              .toUpperCase()}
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

                        <Text style={styles.gold}>
                          {professional?.id === item.id
                            ? '✓'
                            : '○'}
                        </Text>

                      </Pressable>
                    ))}

                    {professionals.length === 0 && (
                      <View style={styles.card}>

                        <Text style={styles.muted}>
                          Nenhum profissional
                          habilitado encontrado.
                        </Text>

                        <Pressable
                          style={styles.outlineButton}
                          onPress={() => {

                            setLoadingProfessionals(true);
                            setError('');

                            setProfessionalReloadKey(
                              (value) => value + 1
                            );

                          }}
                        >
                          <Text style={styles.outlineText}>
                            ATUALIZAR PROFISSIONAIS
                          </Text>
                        </Pressable>

                      </View>
                    )}

                  </>
                )}

              </>
            )}

            {/* ETAPA 4: DATA E HORÁRIO */}

            {step === 3 && (
              <>

                <Text style={styles.sectionTitle}>
                  Data e horário
                </Text>

                <View style={styles.card}>

                  <Text style={styles.itemTitle}>
                    {professional?.name}
                  </Text>

                  <Text style={styles.muted}>
                    {service?.name} —{' '}
                    {service?.duration_minutes} minutos
                  </Text>

                  <Text style={styles.label}>
                    Data do atendimento
                  </Text>

                  <View style={styles.dateRow}>

                    <Pressable
                      style={styles.arrowButton}
                      onPress={() => moveDate(-1)}
                    >
                      <Text style={styles.arrowText}>
                        ‹
                      </Text>
                    </Pressable>

                    <TextInput
                      style={[
                        styles.input,
                        styles.dateInput,
                      ]}
                      value={date}
                      onChangeText={changeDate}
                      placeholder="AAAA-MM-DD"
                      placeholderTextColor="#777777"
                      maxLength={10}
                    />

                    <Pressable
                      style={styles.arrowButton}
                      onPress={() => moveDate(1)}
                    >
                      <Text style={styles.arrowText}>
                        ›
                      </Text>
                    </Pressable>

                  </View>

                  <Text style={styles.muted}>
                    Antecedência máxima:{' '}
                    {settings?.max_advance_days} dias.
                  </Text>

                  <Pressable
                    disabled={loadingSlots}
                    style={[
                      styles.primaryButton,
                      loadingSlots &&
                        styles.disabled,
                    ]}
                    onPress={() =>
                      void searchAvailableSlots()
                    }
                  >
                    {loadingSlots ? (
                      <ActivityIndicator
                        color={DARK}
                      />
                    ) : (
                      <Text style={styles.primaryText}>
                        CONSULTAR HORÁRIOS
                      </Text>
                    )}
                  </Pressable>

                </View>

                {searchedDate === date &&
                  !loadingSlots && (
                    <View style={styles.card}>

                      <Text style={styles.itemTitle}>
                        Horários disponíveis
                      </Text>

                      <Text style={styles.muted}>
                        {slots.length} horários encontrados.
                      </Text>

                      {slots.length === 0 ? (
                        <Text style={styles.muted}>
                          Não existem horários livres
                          para esta data. Escolha outro dia.
                        </Text>
                      ) : (
                        <View style={styles.slotGrid}>

                          {slots.map((slot) => {

                            const selected =
                              selectedSlot?.starts_at ===
                              slot.starts_at;

                            return (
                              <Pressable
                                key={slot.starts_at}
                                style={[
                                  styles.slotButton,
                                  selected &&
                                    styles.slotSelected,
                                ]}
                                onPress={() => {

                                  if (saveLock.current) return;
                                  setSelectedSlot(slot);
                                  setError('');

                                }}
                              >
                                <Text
                                  style={[
                                    styles.slotText,
                                    selected &&
                                      styles.slotSelectedText,
                                  ]}
                                >
                                  {formatTime(
                                    slot.starts_at
                                  )}
                                </Text>
                              </Pressable>
                            );

                          })}

                        </View>
                      )}

                      {selectedSlot && (
                        <Text style={styles.price}>
                          Selecionado:{' '}
                          {formatTime(
                            selectedSlot.starts_at
                          )}
                          {' — '}
                          {formatTime(
                            selectedSlot.ends_at
                          )}
                        </Text>
                      )}

                    </View>
                  )}

              </>
            )}

            {/* ETAPA 5: REVISÃO */}

            {step === 4 && (
              <>

                <Text style={styles.sectionTitle}>
                  Revisar agendamento
                </Text>

                <Text style={styles.muted}>
                  Confira os dados antes de
                  confirmar a reserva.
                </Text>

                {renderSummary()}

                <View style={styles.card}>

                  <Text style={styles.label}>
                    Observações
                  </Text>

                  <TextInput
                    style={styles.textArea}
                    value={notes}
                    onChangeText={setNotes}
                    editable={!saving}
                    multiline
                    maxLength={1000}
                    placeholder="Informações adicionais..."
                    placeholderTextColor="#777777"
                  />

                  <Text style={styles.muted}>
                    {notes.length}/1000 caracteres
                  </Text>

                  <Text style={styles.muted}>
                    O agendamento será registrado
                    em nome do cliente selecionado,
                    identificando o administrador
                    responsável.
                  </Text>

                  <Text style={styles.muted}>
                    A disponibilidade e o valor
                    serão validados novamente
                    pelo servidor.
                  </Text>

                </View>

              </>
            )}

            {/* MENSAGENS DE ERRO */}

            {error ? (
              <View style={styles.errorBox}>

                <Text style={styles.error}>
                  {error}
                </Text>

                {step === 4 && (
                  <Pressable
                    disabled={saving}
                    style={styles.outlineButton}
                    onPress={() =>
                      router.replace(
                        '/admin/agendamentos'
                      )
                    }
                  >
                    <Text style={styles.outlineText}>
                      CONFERIR AGENDA
                    </Text>
                  </Pressable>
                )}

              </View>
            ) : null}

            {/* NAVEGAÇÃO */}

            <View style={styles.navigation}>

              {step > 0 && (
                <Pressable
                  disabled={saving}
                  style={[
                    styles.outlineButton,
                    styles.navigationButton,
                    saving && styles.disabled,
                  ]}
                  onPress={previousStep}
                >
                  <Text style={styles.outlineText}>
                    VOLTAR
                  </Text>
                </Pressable>
              )}

              {step < 4 ? (
                <Pressable
                  disabled={!canContinue()}
                  style={[
                    styles.primaryButton,
                    styles.navigationButton,
                    !canContinue() &&
                      styles.disabled,
                  ]}
                  onPress={nextStep}
                >
                  <Text style={styles.primaryText}>
                    CONTINUAR
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  disabled={saving || pending}
                  style={[
                    styles.primaryButton,
                    styles.navigationButton,
                    (saving || pending) && styles.disabled,
                  ]}
                  onPress={() =>
                    void confirmAppointment()
                  }
                >
                  {saving ? (
                    <ActivityIndicator
                      color={DARK}
                    />
                  ) : (
                    <Text style={styles.primaryText}>
                      CONFIRMAR AGENDAMENTO
                    </Text>
                  )}
                </Pressable>
              )}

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
    paddingBottom: 50,
  },

  header: {
    minHeight: 76,
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#292929',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 15,
  },

  logo: {
    color: LIGHT,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 3,
  },

  gold: {
    color: GOLD,
  },

  link: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
  },

  content: {
    width: '100%',
    maxWidth: 850,
    alignSelf: 'center',
    padding: 20,
    gap: 18,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },

  title: {
    color: LIGHT,
    fontSize: 32,
    fontWeight: '800',
  },

  sectionTitle: {
    color: LIGHT,
    fontSize: 24,
    fontWeight: '800',
  },

  description: {
    color: MUTED,
    fontSize: 14,
    lineHeight: 22,
  },

  muted: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 20,
  },

  label: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '700',
  },

  card: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 8,
    padding: 18,
    gap: 14,
  },

  progressRow: {
    flexDirection: 'row',
    gap: 6,
  },

  progressItem: {
    flex: 1,
    minWidth: 0,
    gap: 8,
  },

  progressBar: {
    height: 4,
    borderRadius: 4,
    backgroundColor: '#333333',
  },

  progressActive: {
    backgroundColor: GOLD,
  },

  progressLabel: {
    color: MUTED,
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },

  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  chip: {
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: CARD,
  },

  chipText: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '700',
  },

  selected: {
    borderColor: GOLD,
    backgroundColor: '#211E18',
  },

  optionCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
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
    fontSize: 16,
    fontWeight: '700',
  },

  price: {
    color: GOLD,
    fontSize: 15,
    fontWeight: '800',
  },

  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#29251D',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    color: GOLD,
    fontSize: 20,
    fontWeight: '800',
  },

  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  dateInput: {
    flex: 1,
    minWidth: 0,
    textAlign: 'center',
  },

  input: {
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    minHeight: 48,
    padding: 12,
    color: LIGHT,
    fontSize: 15,
  },

  arrowButton: {
    width: 44,
    height: 48,
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },

  arrowText: {
    color: GOLD,
    fontSize: 28,
  },

  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  slotButton: {
    minWidth: 65,
    flexGrow: 1,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    padding: 14,
    alignItems: 'center',
  },

  slotSelected: {
    backgroundColor: GOLD,
    borderColor: GOLD,
  },

  slotText: {
    color: LIGHT,
    fontSize: 14,
    fontWeight: '700',
  },

  slotSelectedText: {
    color: DARK,
  },

  summaryItem: {
    gap: 5,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#292929',
  },

  divider: {
    height: 1,
    backgroundColor: '#333333',
    marginVertical: 4,
  },

  total: {
    color: GOLD,
    fontSize: 30,
    fontWeight: '900',
  },

  textArea: {
    minHeight: 110,
    backgroundColor: DARK,
    color: LIGHT,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    padding: 14,
    textAlignVertical: 'top',
    fontSize: 14,
  },

  navigation: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },

  navigationButton: {
    flexGrow: 1,
  },

  primaryButton: {
    minHeight: 48,
    backgroundColor: GOLD,
    borderRadius: 6,
    padding: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },

  primaryText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
  },

  outlineButton: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  outlineText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },

  disabled: {
    opacity: 0.4,
  },

  loadingBox: {
    padding: 35,
    alignItems: 'center',
    gap: 15,
  },

  errorBox: {
    backgroundColor: '#241616',
    borderWidth: 1,
    borderColor: '#783838',
    borderRadius: 6,
    padding: 14,
    gap: 12,
  },

  error: {
    color: '#F87171',
    fontSize: 13,
    lineHeight: 20,
  },

  successIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#163522',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginVertical: 12,
  },

  successCheck: {
    color: '#4ADE80',
    fontSize: 36,
    fontWeight: '900',
  },

  successTitle: {
    color: '#4ADE80',
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
  },

  code: {
    color: LIGHT,
    fontSize: 12,
    lineHeight: 20,
  },

});