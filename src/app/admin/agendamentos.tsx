import { router, useFocusEffect } from 'expo-router';
import AppointmentStatusManager from '@/components/appointment-status-manager';

import {
  APPOINTMENT_STATUS_LABELS,
  APPOINTMENT_STATUS_COLORS,
  type Appointment,
  type AppointmentStatus,
} from '@/types/appointment';
import {
  useCallback,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import { DateTime } from 'luxon';

import {
  getAdminAppointments,
} from '@/services/admin-appointments-api';

import {
  getBookingSettings,
} from '@/services/availability-api';

import type {
  AdminAppointment,
  AgendaView,
} from '@/types/admin-appointment';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

const STATUSES: AppointmentStatus[] = [
  'confirmed',
  'in_progress',
  'completed',
  'cancelled',
  'no_show',
];

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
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

  return 'Não foi possível carregar a agenda.';
}

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export default function AdminAppointmentsScreen() {
  const { width } = useWindowDimensions();

  const isWide = width >= 850;

  const [appointments, setAppointments] =
    useState<AdminAppointment[]>([]);

  const [timezone, setTimezone] =
    useState('America/Recife');

  const [selectedDate, setSelectedDate] =
    useState('');

  const [loadedDate, setLoadedDate] =
    useState('');

  const [loadedView, setLoadedView] =
    useState<AgendaView>('day');

  const [viewMode, setViewMode] =
    useState<AgendaView>('day');

  const [professionalId, setProfessionalId] =
    useState('all');

  const [categoryId, setCategoryId] =
    useState('all');

  const [status, setStatus] =
    useState<AppointmentStatus | 'all'>('all');

  const [search, setSearch] =
    useState('');

  const [selectedAppointment, setSelectedAppointment] =
    useState<AdminAppointment | null>(null);

  const [updatingStatus, setUpdatingStatus] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  const [reloadKey, setReloadKey] =
    useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      void reloadKey;

      async function loadAgenda() {
        try {
          const settings = await getBookingSettings();

          const zone = settings.timezone;

          const date =
            selectedDate ||
            DateTime.now()
              .setZone(zone)
              .toFormat('yyyy-MM-dd');

          const parsed = DateTime.fromISO(date, {
            zone,
          });

          if (!parsed.isValid) {
            throw new Error('Data inválida.');
          }

          const start = parsed.startOf('day');

          const end = start.plus({
            days: viewMode === 'day' ? 1 : 7,
          });

          const startsAt = start.toUTC().toISO();
          const endsAt = end.toUTC().toISO();

          if (!startsAt || !endsAt) {
            throw new Error('Período inválido.');
          }

          const data = await getAdminAppointments(
            startsAt,
            endsAt
          );

          if (!active) return;

          setTimezone(zone);
          setAppointments(data);
          setLoadedDate(date);
          setLoadedView(viewMode);
          setError('');
        } catch (err) {
          if (!active) return;

          setAppointments([]);
          setError(getErrorMessage(err));
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      // Inicia o carregamento de forma assíncrona.
      const timer = setTimeout(() => {
        if (!active) return;

        setLoading(true);
        setError('');

        void loadAgenda();
      }, 0);

      return () => {
        active = false;
        clearTimeout(timer);
      };
    }, [selectedDate, viewMode, reloadKey])
  );

  function formatTime(value: string) {
    return DateTime.fromISO(value, {
      setZone: true,
    })
      .setZone(timezone)
      .toFormat('HH:mm');
  }

  function formatDateTime(value: string) {
    return DateTime.fromISO(value, {
      setZone: true,
    })
      .setZone(timezone)
      .toFormat("dd/MM/yyyy 'às' HH:mm");
  }

  function getAppointmentDate(value: string) {
    return DateTime.fromISO(value, {
      setZone: true,
    })
      .setZone(timezone)
      .toFormat('yyyy-MM-dd');
  }

  function formatDay(value: string) {
    return DateTime.fromISO(value, {
      zone: timezone,
    })
      .setLocale('pt-BR')
      .toFormat("cccc, dd 'de' MMMM");
  }

  const currentDate =
    selectedDate || loadedDate;

  function moveDate(direction: number) {
    if (loading || !currentDate) return;

    const parsed = DateTime.fromISO(
      currentDate,
      { zone: timezone }
    );

    if (!parsed.isValid) return;

    const next = parsed.plus({
      days: direction * (
        viewMode === 'day' ? 1 : 7
      ),
    });

    setLoading(true);
    setSelectedAppointment(null);
    setSelectedDate(
      next.toFormat('yyyy-MM-dd')
    );
  }

  function goToToday() {
    if (loading) return;

    const today = DateTime.now()
      .setZone(timezone)
      .toFormat('yyyy-MM-dd');

    setLoading(true);
    setSelectedAppointment(null);
    setSelectedDate(today);
    setReloadKey((value) => value + 1);
  }

  function changeView(mode: AgendaView) {
    if (mode === viewMode || loading) return;

    setLoading(true);
    setSelectedAppointment(null);
    setViewMode(mode);
  }

  function refreshAgenda() {
    setLoading(true);
    setSelectedAppointment(null);
    setReloadKey((value) => value + 1);
  }

  function clearFilters() {
    setProfessionalId('all');
    setCategoryId('all');
    setStatus('all');
    setSearch('');
  }

    function handleAppointmentUpdated(
    updated: Appointment
    ) {

     setAppointments((current) =>
        current.map((item) =>
        item.id === updated.id
            ? { ...item, ...updated }
            : item
        )
    );

     setSelectedAppointment((current) =>
        current && current.id === updated.id
        ? { ...current, ...updated }
        : current
    );

    }

    function closeAppointmentDetails() {

    if (updatingStatus) return;

     setSelectedAppointment(null);

    }


  const professionals = Array.from(
    new Map(
      appointments.map((item) => [
        item.professional_id,
        {
          id: item.professional_id,
          name: item.professional_name,
        },
      ])
    ).values()
  ).sort((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR')
  );

  const categories = Array.from(
    new Map(
      appointments.map((item) => [
        item.category_id,
        {
          id: item.category_id,
          name: item.category_name,
        },
      ])
    ).values()
  ).sort((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR')
  );

  const searchTerm = normalizeText(search);

  const filteredAppointments =
    appointments.filter((item) => {

      const matchesProfessional =
        professionalId === 'all' ||
        item.professional_id === professionalId;

      const matchesCategory =
        categoryId === 'all' ||
        item.category_id === categoryId;

      const matchesStatus =
        status === 'all' ||
        item.status === status;

      const searchableText = normalizeText(
        [
          item.client_name,
          item.client_phone ?? '',
          item.service_name,
          item.professional_name,
        ].join(' ')
      );

      const phoneSearch =
        searchTerm.replace(/\D/g, '');

      const matchesPhone =
        phoneSearch.length > 0 &&
        /^[\d\s()+.-]+$/.test(searchTerm) &&
        (item.client_phone ?? '')
          .replace(/\D/g, '')
          .includes(phoneSearch);

      const matchesSearch =
        !searchTerm ||
        searchableText.includes(searchTerm) ||
        matchesPhone;

      return (
        matchesProfessional &&
        matchesCategory &&
        matchesStatus &&
        matchesSearch
      );
    });

  const totalAppointments =
    filteredAppointments.length;

  const confirmedCount =
    filteredAppointments.filter(
      (item) => item.status === 'confirmed'
    ).length;

  const inProgressCount =
    filteredAppointments.filter(
      (item) => item.status === 'in_progress'
    ).length;

  const completedCount =
    filteredAppointments.filter(
      (item) => item.status === 'completed'
    ).length;

  const cancelledCount =
    filteredAppointments.filter(
      (item) => item.status === 'cancelled'
    ).length;

  const noShowCount =
    filteredAppointments.filter(
      (item) => item.status === 'no_show'
    ).length;

  const expectedRevenue =
    filteredAppointments
      .filter((item) =>
        item.status === 'confirmed' ||
        item.status === 'in_progress' ||
        item.status === 'completed'
      )
      .reduce(
        (total, item) =>
          total + Number(item.service_price),
        0
      );

  const stats = [
    {
      label: 'Agendamentos',
      value: String(totalAppointments),
      color: GOLD,
    },
    {
      label: 'Receita prevista',
      value: formatCurrency(expectedRevenue),
      color: GOLD,
    },
    {
      label: 'Confirmados',
      value: String(confirmedCount),
      color: GOLD,
    },
    {
      label: 'Em atendimento',
      value: String(inProgressCount),
      color: '#60A5FA',
    },
    {
      label: 'Concluídos',
      value: String(completedCount),
      color: '#4ADE80',
    },
    {
      label: 'Cancelados',
      value: String(cancelledCount),
      color: '#F87171',
    },
    {
      label: 'Não compareceram',
      value: String(noShowCount),
      color: MUTED,
    },
  ];

  const groupedAppointments = Array.from(
    filteredAppointments.reduce(
      (groups, item) => {
        const day = getAppointmentDate(
          item.starts_at
        );

        const current = groups.get(day) ?? [];

        current.push(item);

        groups.set(day, current);

        return groups;
      },
      new Map<string, AdminAppointment[]>()
    ).entries()
  );

  const filtersActive =
    professionalId !== 'all' ||
    categoryId !== 'all' ||
    status !== 'all' ||
    search.trim().length > 0;

  const periodLabel = loadedDate
    ? loadedView === 'day'
      ? formatDay(loadedDate)
      : (
        DateTime.fromISO(loadedDate, {
          zone: timezone,
        }).toFormat('dd/MM/yyyy') +
        ' — ' +
        DateTime.fromISO(loadedDate, {
          zone: timezone,
        })
          .plus({ days: 6 })
          .toFormat('dd/MM/yyyy')
      )
    : 'Carregando período...';

  const showResults =
    !loading &&
    !error &&
    loadedView === viewMode &&
    (
      !selectedDate ||
      loadedDate === selectedDate
    );

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* CABEÇALHO */}

        <View style={styles.header}>
          <Pressable
            onPress={() => router.replace('/admin')}
          >
            <Text style={styles.logo}>
              BARBER
              <Text style={styles.gold}>.</Text>
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.replace('/admin')}
          >
            <Text style={styles.link}>
              VOLTAR AO PAINEL
            </Text>
          </Pressable>
        </View>

        <View style={styles.content}>

          {/* APRESENTAÇÃO */}

          <View style={styles.intro}>
            <View style={styles.flex}>
              <Text style={styles.eyebrow}>
                GESTÃO DE ATENDIMENTOS
              </Text>

              <Text style={styles.title}>
                Agenda administrativa
              </Text>

              <Text style={styles.description}>
                Acompanhe os agendamentos
                do estabelecimento.
              </Text>
            </View>

            <Pressable
              style={styles.primaryButton}
              onPress={() =>
                router.push('./admin/novo-agendamento')
              }
            >
              <Text style={styles.primaryText}>
                + NOVO AGENDAMENTO
              </Text>
            </Pressable>

            <Pressable
              disabled={loading}
              style={[
                styles.primaryButton,
                loading && styles.disabled,
              ]}
              onPress={refreshAgenda}
            >
              <Text style={styles.primaryText}>
                ATUALIZAR AGENDA
              </Text>
            </Pressable>
          </View>

          {/* NAVEGAÇÃO DO PERÍODO */}

          <View style={styles.card}>
            <View style={styles.row}>
              <Pressable
                disabled={loading}
                style={[
                  styles.viewButton,
                  viewMode === 'day' &&
                    styles.selected,
                ]}
                onPress={() => changeView('day')}
              >
                <Text style={styles.link}>
                  AGENDA DIÁRIA
                </Text>
              </Pressable>

              <Pressable
                disabled={loading}
                style={[
                  styles.viewButton,
                  viewMode === 'week' &&
                    styles.selected,
                ]}
                onPress={() => changeView('week')}
              >
                <Text style={styles.link}>
                  AGENDA SEMANAL
                </Text>
              </Pressable>
            </View>

            <View style={styles.dateNavigation}>
              <Pressable
                disabled={loading || !currentDate}
                style={[
                  styles.arrowButton,
                  loading && styles.disabled,
                ]}
                onPress={() => moveDate(-1)}
              >
                <Text style={styles.arrow}>‹</Text>
              </Pressable>

              <View style={styles.dateContent}>
                <Text style={styles.periodTitle}>
                  {periodLabel}
                </Text>
              </View>

              <Pressable
                disabled={loading || !currentDate}
                style={[
                  styles.arrowButton,
                  loading && styles.disabled,
                ]}
                onPress={() => moveDate(1)}
              >
                <Text style={styles.arrow}>›</Text>
              </Pressable>
            </View>

            <Pressable
              disabled={loading}
              style={styles.secondaryButton}
              onPress={goToToday}
            >
              <Text style={styles.link}>
                VOLTAR PARA HOJE
              </Text>
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator
                color={GOLD}
                size="large"
              />

              <Text style={styles.description}>
                Carregando agendamentos...
              </Text>
            </View>
          ) : error ? (
            <View style={styles.card}>
              <Text style={styles.error}>
                {error}
              </Text>

              <Pressable
                style={styles.primaryButton}
                onPress={refreshAgenda}
              >
                <Text style={styles.primaryText}>
                  TENTAR NOVAMENTE
                </Text>
              </Pressable>
            </View>
          ) : showResults ? (
            <>
              {/* INDICADORES */}

              <View style={styles.statsGrid}>
                {stats.map((item) => (
                  <View
                    key={item.label}
                    style={[
                      styles.statCard,
                      {
                        width: isWide
                          ? '23.5%'
                          : '48%',
                      },
                    ]}
                  >
                    <Text style={styles.statLabel}>
                      {item.label}
                    </Text>

                    <Text
                      style={[
                        styles.statValue,
                        { color: item.color },
                      ]}
                    >
                      {item.value}
                    </Text>
                  </View>
                ))}
              </View>

              <Text style={styles.description}>
                Os indicadores consideram
                os filtros selecionados.
                A receita prevista não representa
                pagamentos recebidos.
              </Text>

              {/* FILTROS */}

              <View style={styles.card}>
                <View style={styles.between}>
                  <Text style={styles.sectionTitle}>
                    Filtros
                  </Text>

                  <Pressable onPress={clearFilters}>
                    <Text style={styles.link}>
                      LIMPAR FILTROS
                    </Text>
                  </Pressable>
                </View>

                <TextInput
                  style={styles.input}
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Nome, telefone ou serviço..."
                  placeholderTextColor="#777777"
                />

                <Text style={styles.label}>
                  Profissional
                </Text>

                <View style={styles.row}>
                  <Pressable
                    style={[
                      styles.chip,
                      professionalId === 'all' &&
                        styles.selected,
                    ]}
                    onPress={() =>
                      setProfessionalId('all')
                    }
                  >
                    <Text style={styles.chipText}>
                      Todos
                    </Text>
                  </Pressable>

                  {professionals.map((item) => (
                    <Pressable
                      key={item.id}
                      style={[
                        styles.chip,
                        professionalId === item.id &&
                          styles.selected,
                      ]}
                      onPress={() =>
                        setProfessionalId(item.id)
                      }
                    >
                      <Text style={styles.chipText}>
                        {item.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.label}>
                  Categoria
                </Text>

                <View style={styles.row}>
                  <Pressable
                    style={[
                      styles.chip,
                      categoryId === 'all' &&
                        styles.selected,
                    ]}
                    onPress={() =>
                      setCategoryId('all')
                    }
                  >
                    <Text style={styles.chipText}>
                      Todas
                    </Text>
                  </Pressable>

                  {categories.map((item) => (
                    <Pressable
                      key={item.id}
                      style={[
                        styles.chip,
                        categoryId === item.id &&
                          styles.selected,
                      ]}
                      onPress={() =>
                        setCategoryId(item.id)
                      }
                    >
                      <Text style={styles.chipText}>
                        {item.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.label}>
                  Status
                </Text>

                <View style={styles.row}>
                  <Pressable
                    style={[
                      styles.chip,
                      status === 'all' &&
                        styles.selected,
                    ]}
                    onPress={() => setStatus('all')}
                  >
                    <Text style={styles.chipText}>
                      Todos
                    </Text>
                  </Pressable>

                  {STATUSES.map((item) => (
                    <Pressable
                      key={item}
                      style={[
                        styles.chip,
                        status === item &&
                          styles.selected,
                      ]}
                      onPress={() => setStatus(item)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color:
                              APPOINTMENT_STATUS_COLORS[
                                item
                              ],
                          },
                        ]}
                      >
                        {APPOINTMENT_STATUS_LABELS[item]}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* LISTAGEM */}

              <View style={styles.between}>
                <Text style={styles.sectionTitle}>
                  Atendimentos
                </Text>

                <Text style={styles.description}>
                  {filteredAppointments.length}
                  {' de '}
                  {appointments.length}
                  {' resultados'}
                </Text>
              </View>

              {!filteredAppointments.length ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyTitle}>
                    Nenhum atendimento encontrado
                  </Text>

                  <Text style={styles.description}>
                    {filtersActive
                      ? 'Altere os filtros para continuar.'
                      : 'Não existem reservas neste período.'}
                  </Text>

                  {filtersActive && (
                    <Pressable
                      style={styles.secondaryButton}
                      onPress={clearFilters}
                    >
                      <Text style={styles.link}>
                        LIMPAR FILTROS
                      </Text>
                    </Pressable>
                  )}
                </View>
              ) : (
                groupedAppointments.map(
                  ([day, items]) => (
                    <View
                      key={day}
                      style={styles.dayGroup}
                    >
                      <Text style={styles.dayTitle}>
                        {formatDay(day)}
                      </Text>

                      {items.map((item) => (
                        <Pressable
                          key={item.id}
                          style={styles.appointmentCard}
                          onPress={() =>
                            setSelectedAppointment(item)
                          }
                        >
                          <View style={styles.appointmentTop}>
                            <View style={styles.timeBox}>
                              <Text style={styles.startTime}>
                                {formatTime(item.starts_at)}
                              </Text>

                              <Text style={styles.description}>
                                {formatTime(item.ends_at)}
                              </Text>
                            </View>

                            <View
                              style={[
                                styles.statusLine,
                                {
                                  backgroundColor:
                                    APPOINTMENT_STATUS_COLORS[
                                      item.status
                                    ],
                                },
                              ]}
                            />

                            <View style={styles.flex}>
                              <Text style={styles.serviceName}>
                                {item.service_name}
                              </Text>

                              <Text style={styles.clientName}>
                                {item.client_name}
                              </Text>

                              {/* IDENTIFICAÇÃO DO TIPO DE CLIENTE */}

                              <Text
                                style={{
                                  color: item.client_id
                                    ? '#C8A45D'
                                    : '#AAAAAA',
                                  fontSize: 10,
                                  fontWeight: '700',
                                }}
                              >
                                {item.client_id
                                  ? 'CLIENTE COM CONTA'
                                  : 'CLIENTE SEM CONTA'}
                              </Text>

                              <Text style={styles.description}>
                                {item.professional_name}
                              </Text>

                              <Text
                                style={[
                                  styles.statusText,
                                  {
                                    color:
                                      APPOINTMENT_STATUS_COLORS[
                                        item.status
                                      ],
                                  },
                                ]}
                              >
                                {APPOINTMENT_STATUS_LABELS[
                                  item.status
                                ]}
                              </Text>
                            </View>

                            {isWide && (
                              <Text style={styles.price}>
                                {formatCurrency(
                                  item.service_price
                                )}
                              </Text>
                            )}
                          </View>

                          <View style={styles.appointmentFooter}>
                            <Text style={styles.description}>
                              {item.duration_minutes} min
                              {' • '}
                              {item.category_name}
                            </Text>

                            {!isWide && (
                              <Text style={styles.price}>
                                {formatCurrency(
                                  item.service_price
                                )}
                              </Text>
                            )}

                            <Text style={styles.link}>
                              VER DETALHES
                            </Text>
                          </View>
                        </Pressable>
                      ))}
                    </View>
                  )
                )
              )}
            </>
          ) : null}
        </View>
      </ScrollView>

      {/* MODAL DE DETALHES */}

      <Modal
         visible={selectedAppointment !== null}
         transparent
         animationType="fade"
         onRequestClose={closeAppointmentDetails}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {selectedAppointment && (
              <ScrollView
                contentContainerStyle={
                  styles.modalContent
                }
              >
                <View style={styles.between}>
                  <Text style={styles.eyebrow}>
                    DETALHES DA RESERVA
                  </Text>

                  <Pressable
                    disabled={updatingStatus}
                     onPress={closeAppointmentDetails}
                    >
                     <Text style={styles.closeButton}>
                         ×
                     </Text>
                  </Pressable>
                </View>

                <Text style={styles.sectionTitle}>
                  {selectedAppointment.service_name}
                </Text>

                <Text
                  style={[
                    styles.statusText,
                    {
                      color:
                        APPOINTMENT_STATUS_COLORS[
                          selectedAppointment.status
                        ],
                    },
                  ]}
                >
                  {APPOINTMENT_STATUS_LABELS[
                    selectedAppointment.status
                  ]}
                </Text>

                {[
                  {
                    label: 'Cliente',
                    value:
                      selectedAppointment.client_name,
                  },
                  {
                    label: 'Telefone',
                    value:
                      selectedAppointment.client_phone ||
                      'Não informado',
                  },
                  {
                    label: 'Profissional',
                    value:
                      selectedAppointment.professional_name,
                  },
                  {
                    label: 'Especialidade',
                    value:
                      selectedAppointment.professional_specialty,
                  },
                  {
                    label: 'Categoria',
                    value:
                      selectedAppointment.category_name,
                  },
                  {
                    label: 'Início',
                    value: formatDateTime(
                      selectedAppointment.starts_at
                    ),
                  },
                  {
                    label: 'Término',
                    value: formatDateTime(
                      selectedAppointment.ends_at
                    ),
                  },
                  {
                    label: 'Duração',
                    value:
                      `${selectedAppointment.duration_minutes} minutos`,
                  },
                  {
                    label: 'Valor registrado',
                    value: formatCurrency(
                      selectedAppointment.service_price
                    ),
                  },
                  {
                    label: 'Observações do cliente',
                    value:
                      selectedAppointment.client_notes ||
                      'Nenhuma observação',
                  },
                  {
                    label: 'Reserva criada em',
                    value: formatDateTime(
                      selectedAppointment.created_at
                    ),
                  },
                  {
                    label: 'Última atualização',
                    value: formatDateTime(
                      selectedAppointment.updated_at
                    ),
                  },
                  {
                    label: 'Código da reserva',
                    value: selectedAppointment.id,
                  },
                ].map((item) => (
                  <View
                    key={item.label}
                    style={styles.detailItem}
                  >
                    <Text style={styles.description}>
                      {item.label}
                    </Text>

                    <Text
                      selectable
                      style={styles.detailValue}
                    >
                      {item.value}
                    </Text>
                  </View>
                ))}

                {selectedAppointment.status ===
                  'cancelled' && (
                  <View style={styles.detailItem}>
                    <Text style={styles.error}>
                      Motivo do cancelamento
                    </Text>

                    <Text style={styles.detailValue}>
                      {selectedAppointment.cancellation_reason ||
                        'Não informado'}
                    </Text>

                    {selectedAppointment.cancelled_at && (
                      <Text style={styles.description}>
                        {formatDateTime(
                          selectedAppointment.cancelled_at
                        )}
                      </Text>
                    )}
                  </View>
                )}      
                <AppointmentStatusManager
                  key={selectedAppointment.id}
                  appointment={selectedAppointment}
                  timezone={timezone}
                  onUpdated={handleAppointmentUpdated}
                  onSavingChange={setUpdatingStatus}
                />
                <Pressable
                    disabled={updatingStatus}
                    style={[
                        styles.primaryButton,
                        updatingStatus && styles.disabled,
                    ]}
                    onPress={closeAppointmentDetails}
                    >
                  <Text style={styles.primaryText}>
                    FECHAR DETALHES
                  </Text>
                </Pressable>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </>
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
    maxWidth: 1200,
    alignSelf: 'center',
    padding: 20,
    gap: 22,
  },

  intro: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 20,
  },

  flex: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
  },

  title: {
    color: LIGHT,
    fontSize: 32,
    fontWeight: '800',
  },

  description: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 20,
  },

  card: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 10,
    padding: 20,
    gap: 16,
  },

  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },

  between: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },

  viewButton: {
    flexGrow: 1,
    borderWidth: 1,
    borderColor: '#444444',
    backgroundColor: DARK,
    borderRadius: 6,
    padding: 15,
    alignItems: 'center',
  },

  selected: {
    backgroundColor: '#29251D',
    borderColor: GOLD,
  },

  dateNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  arrowButton: {
    width: 44,
    height: 44,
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

  dateContent: {
    flex: 1,
    alignItems: 'center',
  },

  periodTitle: {
    color: LIGHT,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    textTransform: 'capitalize',
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },

  statCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 8,
    padding: 15,
    gap: 10,
  },

  statLabel: {
    color: MUTED,
    fontSize: 12,
  },

  statValue: {
    fontSize: 23,
    fontWeight: '800',
  },

  sectionTitle: {
    color: LIGHT,
    fontSize: 21,
    fontWeight: '700',
  },

  label: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '700',
  },

  input: {
    minHeight: 48,
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    padding: 14,
    color: LIGHT,
    fontSize: 14,
  },

  chip: {
    borderWidth: 1,
    borderColor: '#444444',
    backgroundColor: DARK,
    borderRadius: 6,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },

  chipText: {
    color: LIGHT,
    fontSize: 12,
    fontWeight: '600',
  },

  dayGroup: {
    gap: 12,
  },

  dayTitle: {
    color: GOLD,
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'capitalize',
  },

  appointmentCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 8,
    padding: 16,
    gap: 14,
  },

  appointmentTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  timeBox: {
    minWidth: 55,
    gap: 4,
  },

  startTime: {
    color: GOLD,
    fontSize: 20,
    fontWeight: '800',
  },

  statusLine: {
    width: 3,
    height: 65,
    borderRadius: 3,
  },

  serviceName: {
    color: LIGHT,
    fontSize: 16,
    fontWeight: '700',
  },

  clientName: {
    color: LIGHT,
    fontSize: 14,
  },

  statusText: {
    fontSize: 12,
    fontWeight: '800',
  },

  price: {
    color: GOLD,
    fontSize: 15,
    fontWeight: '800',
  },

  appointmentFooter: {
    borderTopWidth: 1,
    borderTopColor: '#333333',
    paddingTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  primaryButton: {
    minHeight: 46,
    backgroundColor: GOLD,
    borderRadius: 6,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  primaryText: {
    color: DARK,
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  disabled: {
    opacity: 0.4,
  },

  loadingBox: {
    padding: 40,
    alignItems: 'center',
    gap: 15,
  },

  error: {
    color: '#F87171',
    fontSize: 14,
    lineHeight: 21,
  },

  emptyBox: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 8,
    padding: 30,
    alignItems: 'center',
    gap: 14,
  },

  emptyTitle: {
    color: LIGHT,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },

  modalCard: {
    width: '100%',
    maxWidth: 600,
    maxHeight: '90%',
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 12,
    overflow: 'hidden',
  },

  modalContent: {
    padding: 22,
    gap: 18,
  },

  closeButton: {
    color: GOLD,
    fontSize: 30,
    paddingHorizontal: 8,
  },

  detailItem: {
    borderBottomWidth: 1,
    borderBottomColor: '#333333',
    paddingBottom: 12,
    gap: 6,
  },

  detailValue: {
    color: LIGHT,
    fontSize: 15,
    lineHeight: 22,
  },
});