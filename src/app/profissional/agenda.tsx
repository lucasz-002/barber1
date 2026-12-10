import { router, useFocusEffect } from 'expo-router';
import ProfessionalAppointmentStatusManager
  from '@/components/professional-appointment-status-manager';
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

import { useAuth } from '@/contexts/auth-context';

import {
  getCurrentProfessionalId,
  getProfessionalAppointments,
} from '@/services/professional-appointments-api';

import {
  getBookingSettings,
} from '@/services/availability-api';

import {
  APPOINTMENT_STATUS_LABELS,
  APPOINTMENT_STATUS_COLORS,
  type AppointmentStatus,
  type Appointment,
} from '@/types/appointment';

import type {
  ProfessionalAppointment,
  ProfessionalAgendaView,
} from '@/types/professional-appointment';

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
  return Number(value).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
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

  return 'Não foi possível carregar sua agenda.';
}

export default function ProfessionalAgendaScreen() {

  const { width } = useWindowDimensions();

  const { profile } = useAuth();

  const isWide = width >= 850;

  const [appointments, setAppointments] =
    useState<ProfessionalAppointment[]>([]);

  const [timezone, setTimezone] =
    useState('America/Recife');

  const [selectedDate, setSelectedDate] =
    useState('');

  const [loadedDate, setLoadedDate] =
    useState('');

  const [viewMode, setViewMode] =
    useState<ProfessionalAgendaView>('day');

  const [loadedView, setLoadedView] =
    useState<ProfessionalAgendaView>('day');

  const [status, setStatus] =
    useState<AppointmentStatus | 'all'>('all');

  const [search, setSearch] =
    useState('');

  const [
    selectedAppointment,
    setSelectedAppointment,
  ] = useState<ProfessionalAppointment | null>(null);
  const [updatingStatus, setUpdatingStatus] =
  useState(false);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  const [reloadKey, setReloadKey] =
    useState(0);

  // CARREGAMENTO DA AGENDA

  useFocusEffect(
    useCallback(() => {

      let active = true;

      void reloadKey;

      async function loadAgenda() {

        try {

          const [
            settings,
            professionalId,
          ] = await Promise.all([
            getBookingSettings(),
            getCurrentProfessionalId(),
          ]);

          if (!professionalId) {
            throw new Error(
              'Sua conta não está vinculada a um profissional ativo.'
            );
          }

          const zone = settings.timezone;

          const date =
            selectedDate ||
            DateTime.now()
              .setZone(zone)
              .toFormat('yyyy-MM-dd');

          const start = DateTime.fromFormat(
            date,
            'yyyy-MM-dd',
            { zone }
          ).startOf('day');

          if (!start.isValid) {
            throw new Error('Data inválida.');
          }

          const end = start.plus({
            days: viewMode === 'day' ? 1 : 7,
          });

          const startsAt = start.toUTC().toISO();

          const endsAt = end.toUTC().toISO();

          if (!startsAt || !endsAt) {
            throw new Error(
              'Não foi possível calcular o período.'
            );
          }

          const data =
            await getProfessionalAppointments(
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

      const timer = setTimeout(() => {

        setLoading(true);
        setError('');
        setSelectedAppointment(null);

        void loadAgenda();

      }, 0);

      return () => {
        active = false;
        clearTimeout(timer);
      };

    }, [selectedDate, viewMode, reloadKey])
  );

  // FORMATAÇÃO DE DATAS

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
      .setLocale('pt-BR')
      .toFormat("dd/MM/yyyy 'às' HH:mm");

  }

  function formatDay(value: string) {

    return DateTime.fromFormat(
      value,
      'yyyy-MM-dd',
      { zone: timezone }
    )
      .setLocale('pt-BR')
      .toFormat("cccc, dd 'de' MMMM");

  }

  function getAppointmentDate(value: string) {

    return DateTime.fromISO(value, {
      setZone: true,
    })
      .setZone(timezone)
      .toFormat('yyyy-MM-dd');

  }

  // NAVEGAÇÃO ENTRE DATAS

  const currentDate =
    selectedDate || loadedDate;

  function moveDate(direction: number) {

    if (loading || !currentDate) return;

    const current = DateTime.fromFormat(
      currentDate,
      'yyyy-MM-dd',
      { zone: timezone }
    );

    if (!current.isValid) return;

    const next = current.plus({
      days:
        direction *
        (viewMode === 'day' ? 1 : 7),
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

  function changeView(
    value: ProfessionalAgendaView
  ) {

    if (loading || viewMode === value) {
      return;
    }

    setLoading(true);
    setSelectedAppointment(null);
    setViewMode(value);

  }

  function refreshAgenda() {

    if (loading) return;

    setLoading(true);
    setSelectedAppointment(null);
    setReloadKey((value) => value + 1);

  }

  function clearFilters() {

    setStatus('all');
    setSearch('');

  }

function handleAppointmentUpdated(
  updated: Appointment
) {

  setAppointments((current) =>

    current.map((item) =>

      item.id === updated.id

        ? {
            ...item,
            status: updated.status,
            updated_at: updated.updated_at,
            cancellation_reason:
              updated.cancellation_reason,
            cancelled_at: updated.cancelled_at,
          }

        : item

    )

  );

  setSelectedAppointment((current) => {

    if (
      !current ||
      current.id !== updated.id
    ) {
      return current;
    }

    return {
      ...current,
      status: updated.status,
      updated_at: updated.updated_at,
      cancellation_reason:
        updated.cancellation_reason,
      cancelled_at: updated.cancelled_at,
    };

  });

}

function closeAppointmentDetails() {

  if (updatingStatus) return;

  setSelectedAppointment(null);

}

  // FILTROS

  const normalizedSearch =
    normalizeText(search);

  const phoneSearch =
    search.replace(/\D/g, '');

  const filteredAppointments =
    appointments.filter((item) => {

      const matchesStatus =
        status === 'all' ||
        item.status === status;

      const searchableText = normalizeText(
        [
          item.client_name,
          item.client_phone ?? '',
          item.service_name,
          item.category_name,
        ].join(' ')
      );

      const matchesPhone =
        phoneSearch.length > 0 &&
        (item.client_phone ?? '')
          .replace(/\D/g, '')
          .includes(phoneSearch);

      const matchesSearch =
        !normalizedSearch ||
        searchableText.includes(
          normalizedSearch
        ) ||
        matchesPhone;

      return matchesStatus && matchesSearch;

    });

  const filtersActive =
    status !== 'all' ||
    search.trim().length > 0;

  // INDICADORES DO PERÍODO

  const stats = [
    {
      label: 'Total de reservas',
      value: appointments.length,
      color: LIGHT,
    },
    {
      label: 'Confirmados',
      value: appointments.filter(
        (item) => item.status === 'confirmed'
      ).length,
      color: GOLD,
    },
    {
      label: 'Em atendimento',
      value: appointments.filter(
        (item) => item.status === 'in_progress'
      ).length,
      color: '#60A5FA',
    },
    {
      label: 'Concluídos',
      value: appointments.filter(
        (item) => item.status === 'completed'
      ).length,
      color: '#4ADE80',
    },
    {
      label: 'Cancelados',
      value: appointments.filter(
        (item) => item.status === 'cancelled'
      ).length,
      color: '#F87171',
    },
    {
      label: 'Não compareceram',
      value: appointments.filter(
        (item) => item.status === 'no_show'
      ).length,
      color: MUTED,
    },
  ];

  // AGRUPAMENTO POR DATA

  const groupedAppointments =
    new Map<string, ProfessionalAppointment[]>();

  filteredAppointments.forEach((item) => {

    const date =
      getAppointmentDate(item.starts_at);

    const group =
      groupedAppointments.get(date) ?? [];

    group.push(item);

    groupedAppointments.set(date, group);

  });

  // IDENTIFICAÇÃO DO PERÍODO

  const periodStart = DateTime.fromFormat(
    currentDate,
    'yyyy-MM-dd',
    { zone: timezone }
  ).setLocale('pt-BR');

  const periodLabel = !periodStart.isValid
    ? 'Carregando período...'
    : viewMode === 'day'
      ? periodStart.toFormat(
          "dd 'de' MMMM 'de' yyyy"
        )
      : `${periodStart.toFormat('dd/MM/yyyy')} — ${
          periodStart
            .plus({ days: 6 })
            .toFormat('dd/MM/yyyy')
        }`;

  const showResults =
    !loading &&
    !error &&
    loadedView === viewMode &&
    (!selectedDate || loadedDate === selectedDate);

  // DETALHES DO AGENDAMENTO

  function renderAppointmentDetails(
    item: ProfessionalAppointment
  ) {

    const details = [
      {
        label: 'Cliente',
        value: item.client_name,
      },
      {
        label: 'Telefone',
        value:
          item.client_phone ||
          'Não informado',
      },
      {
        label: 'Tipo de cliente',
        value: item.client_id
          ? 'Com conta'
          : 'Sem conta',
      },
      {
        label: 'Profissional',
        value: item.professional_name,
      },
      {
        label: 'Categoria',
        value: item.category_name,
      },
      {
        label: 'Início',
        value: formatDateTime(item.starts_at),
      },
      {
        label: 'Término',
        value: formatDateTime(item.ends_at),
      },
      {
        label: 'Duração',
        value: `${item.duration_minutes} minutos`,
      },
      {
        label: 'Valor registrado',
        value: formatCurrency(item.service_price),
      },
      {
        label: 'Observações do cliente',
        value:
          item.client_notes ||
          'Nenhuma observação.',
      },
      {
        label: 'Reserva criada em',
        value: formatDateTime(item.created_at),
      },
      {
        label: 'Código da reserva',
        value: item.id,
      },
    ];

    return (
      <>

        <Text style={styles.modalService}>
          {item.service_name}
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
          {APPOINTMENT_STATUS_LABELS[item.status]}
        </Text>

        {details.map((detail) => (
          <View
            key={detail.label}
            style={styles.detailItem}
          >

            <Text style={styles.muted}>
              {detail.label}
            </Text>

            <Text
              selectable
              style={styles.detailValue}
            >
              {detail.value}
            </Text>

          </View>
        ))}

        {item.status === 'cancelled' && (
          <View style={styles.cancellationBox}>

            <Text style={styles.errorText}>
              Atendimento cancelado
            </Text>

            <Text style={styles.description}>
              {item.cancellation_reason ||
                'Motivo não informado.'}
            </Text>

            {item.cancelled_at && (
              <Text style={styles.muted}>
                {formatDateTime(item.cancelled_at)}
              </Text>
            )}

          </View>
        )}

      </>
    );

  }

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
            onPress={() =>
              router.replace('/profissional')
            }
          >
            <Text style={styles.logo}>
              BARBER
              <Text style={styles.gold}>.</Text>
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              router.replace('/profissional')
            }
          >
            <Text style={styles.link}>
              VOLTAR AO PAINEL
            </Text>
          </Pressable>

        </View>

        <View style={styles.content}>

          {/* APRESENTAÇÃO */}

          <Text style={styles.eyebrow}>
            ÁREA PROFISSIONAL
          </Text>

          <Text style={styles.title}>
            Minha agenda
          </Text>

          <Text style={styles.description}>
            Olá, {profile?.full_name || 'profissional'}!
            {' '}Acompanhe e organize seus atendimentos.
          </Text>

          <Pressable
            disabled={loading}
            style={[
              styles.outlineButton,
              loading && styles.disabled,
            ]}
            onPress={refreshAgenda}
          >
            <Text style={styles.outlineText}>
              ATUALIZAR AGENDA
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push('./profissional/historico')
            }
            style={{
              borderWidth: 1,
              borderColor: '#C8A45D',
              borderRadius: 6,
              padding: 14,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              style={{
                color: '#C8A45D',
                fontSize: 12,
                fontWeight: '800',
              }}
            >
              VER HISTÓRICO
            </Text>
          </Pressable>

          {/* SELEÇÃO DO PERÍODO */}

          <View style={styles.card}>

            <View style={styles.row}>

              <Pressable
                disabled={loading}
                style={[
                  styles.viewButton,
                  viewMode === 'day' &&
                    styles.viewButtonActive,
                ]}
                onPress={() => changeView('day')}
              >
                <Text
                  style={[
                    styles.viewText,
                    viewMode === 'day' &&
                      styles.viewTextActive,
                  ]}
                >
                  AGENDA DIÁRIA
                </Text>
              </Pressable>

              <Pressable
                disabled={loading}
                style={[
                  styles.viewButton,
                  viewMode === 'week' &&
                    styles.viewButtonActive,
                ]}
                onPress={() => changeView('week')}
              >
                <Text
                  style={[
                    styles.viewText,
                    viewMode === 'week' &&
                      styles.viewTextActive,
                  ]}
                >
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
                <Text style={styles.arrowText}>
                  ‹
                </Text>
              </Pressable>

              <Text style={styles.periodLabel}>
                {periodLabel}
              </Text>

              <Pressable
                disabled={loading || !currentDate}
                style={[
                  styles.arrowButton,
                  loading && styles.disabled,
                ]}
                onPress={() => moveDate(1)}
              >
                <Text style={styles.arrowText}>
                  ›
                </Text>
              </Pressable>

            </View>

            <Pressable
              disabled={loading}
              onPress={goToToday}
            >
              <Text style={styles.todayLink}>
                VOLTAR PARA HOJE
              </Text>
            </Pressable>

          </View>

          {/* CARREGAMENTO */}

          {loading && (
            <View style={styles.loadingBox}>

              <ActivityIndicator
                size="large"
                color={GOLD}
              />

              <Text style={styles.muted}>
                Carregando seus atendimentos...
              </Text>

            </View>
          )}

          {/* ERROS */}

          {!loading && error ? (
            <View style={styles.errorBox}>

              <Text style={styles.errorText}>
                {error}
              </Text>

              <Pressable
                style={styles.outlineButton}
                onPress={refreshAgenda}
              >
                <Text style={styles.outlineText}>
                  TENTAR NOVAMENTE
                </Text>
              </Pressable>

            </View>
          ) : null}

          {showResults && (
            <>

              {/* INDICADORES */}

              <Text style={styles.sectionTitle}>
                Resumo do período
              </Text>

              <View style={styles.statsGrid}>

                {stats.map((item) => (
                  <View
                    key={item.label}
                    style={[
                      styles.statCard,
                      {
                        width: isWide
                          ? '32%'
                          : '48%',
                      },
                    ]}
                  >

                    <Text style={styles.muted}>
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

              {/* FILTROS */}

              <View style={styles.card}>

                <Text style={styles.sectionTitle}>
                  Filtrar atendimentos
                </Text>

                <TextInput
                  style={styles.input}
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Nome, telefone ou serviço..."
                  placeholderTextColor="#777777"
                />

                <Text style={styles.muted}>
                  Status do atendimento
                </Text>

                <View style={styles.chipRow}>

                  <Pressable
                    style={[
                      styles.chip,
                      status === 'all' &&
                        styles.chipActive,
                    ]}
                    onPress={() => setStatus('all')}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        status === 'all' &&
                          styles.gold,
                      ]}
                    >
                      Todos
                    </Text>
                  </Pressable>

                  {STATUSES.map((item) => (
                    <Pressable
                      key={item}
                      style={[
                        styles.chip,
                        status === item &&
                          styles.chipActive,
                      ]}
                      onPress={() => setStatus(item)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          status === item &&
                            styles.gold,
                        ]}
                      >
                        {APPOINTMENT_STATUS_LABELS[item]}
                      </Text>
                    </Pressable>
                  ))}

                </View>

                {filtersActive && (
                  <Pressable onPress={clearFilters}>
                    <Text style={styles.link}>
                      LIMPAR FILTROS
                    </Text>
                  </Pressable>
                )}

              </View>

              {/* LISTAGEM */}

              <View style={styles.listHeader}>

                <Text style={styles.sectionTitle}>
                  Meus atendimentos
                </Text>

                <Text style={styles.muted}>
                  {filteredAppointments.length}
                  {' '}de {appointments.length}
                </Text>

              </View>

              {filteredAppointments.length === 0 ? (
                <View style={styles.emptyBox}>

                  <Text style={styles.emptyIcon}>
                    —
                  </Text>

                  <Text style={styles.emptyTitle}>
                    Nenhum atendimento encontrado
                  </Text>

                  <Text style={styles.emptyDescription}>
                    {filtersActive
                      ? 'Tente alterar os filtros da pesquisa.'
                      : 'Você não possui atendimentos neste período.'}
                  </Text>

                  {filtersActive && (
                    <Pressable
                      style={styles.outlineButton}
                      onPress={clearFilters}
                    >
                      <Text style={styles.outlineText}>
                        LIMPAR FILTROS
                      </Text>
                    </Pressable>
                  )}

                </View>
              ) : (

                Array.from(
                  groupedAppointments.entries()
                ).map(([date, items]) => (
                  <View
                    key={date}
                    style={styles.dayGroup}
                  >

                    <Text style={styles.dayTitle}>
                      {formatDay(date)}
                    </Text>

                    {items.map((item) => (
                      <Pressable
                        key={item.id}
                        style={styles.appointmentCard}
                        onPress={() =>
                          setSelectedAppointment(item)
                        }
                      >

                        <View style={styles.appointmentRow}>

                          {/* HORÁRIO */}

                          <View style={styles.timeBox}>

                            <Text style={styles.startTime}>
                              {formatTime(item.starts_at)}
                            </Text>

                            <Text style={styles.endTime}>
                              {formatTime(item.ends_at)}
                            </Text>

                          </View>

                          {/* INDICADOR DE STATUS */}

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

                          {/* INFORMAÇÕES */}

                          <View style={styles.flex}>

                            <Text style={styles.serviceName}>
                              {item.service_name}
                            </Text>

                            <Text style={styles.clientName}>
                              {item.client_name}
                            </Text>

                            <Text
                              style={[
                                styles.accountType,
                                {
                                  color: item.client_id
                                    ? GOLD
                                    : MUTED,
                                },
                              ]}
                            >
                              {item.client_id
                                ? 'CLIENTE COM CONTA'
                                : 'CLIENTE SEM CONTA'}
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
                              {
                                APPOINTMENT_STATUS_LABELS[
                                  item.status
                                ]
                              }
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

                        <View style={styles.divider} />

                        <View style={styles.appointmentFooter}>

                          <Text style={styles.muted}>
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
                ))

              )}

            </>
          )}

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

                <View style={styles.modalHeader}>

                  <Text style={styles.eyebrow}>
                    DETALHES DO ATENDIMENTO
                  </Text>

                  <Pressable
                    accessibilityLabel="Fechar detalhes"
                    disabled={updatingStatus}
                    onPress={closeAppointmentDetails}
                  >
                    <Text
                      style={[
                        styles.closeText,
                        updatingStatus && styles.disabled,
                      ]}
                    >
                      ×
                    </Text>
                  </Pressable>

                </View>

                {renderAppointmentDetails(
                  selectedAppointment
                )}

                {/* GERENCIAMENTO DO ATENDIMENTO */}

                <ProfessionalAppointmentStatusManager

                  key={selectedAppointment.id}

                  appointment={selectedAppointment}

                  timezone={timezone}

                  onUpdated={handleAppointmentUpdated}

                  onSavingChange={setUpdatingStatus}

                />

                {/* FECHAR MODAL */}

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
    paddingBottom: 50,
  },

  header: {
    minHeight: 76,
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
    maxWidth: 1100,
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
    fontWeight: '900',
  },

  description: {
    color: MUTED,
    fontSize: 14,
    lineHeight: 22,
  },

  muted: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 18,
  },

  sectionTitle: {
    color: LIGHT,
    fontSize: 20,
    fontWeight: '800',
  },

  card: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 8,
    padding: 18,
    gap: 15,
  },

  row: {
    flexDirection: 'row',
    gap: 10,
  },

  viewButton: {
    flex: 1,
    minHeight: 46,
    padding: 10,
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },

  viewButtonActive: {
    backgroundColor: GOLD,
  },

  viewText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },

  viewTextActive: {
    color: DARK,
  },

  dateNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  arrowButton: {
    width: 42,
    height: 44,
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

  periodLabel: {
    flex: 1,
    color: LIGHT,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },

  todayLink: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
    paddingVertical: 8,
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },

  statCard: {
    minHeight: 100,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 8,
    padding: 16,
    gap: 8,
  },

  statValue: {
    fontSize: 30,
    fontWeight: '900',
  },

  input: {
    minHeight: 48,
    padding: 14,
    color: LIGHT,
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    fontSize: 14,
  },

  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  chip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
  },

  chipActive: {
    borderColor: GOLD,
    backgroundColor: '#29251D',
  },

  chipText: {
    color: MUTED,
    fontSize: 12,
    fontWeight: '700',
  },

  listHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  dayGroup: {
    gap: 12,
  },

  dayTitle: {
    color: GOLD,
    fontSize: 14,
    fontWeight: '800',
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

  appointmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  timeBox: {
    minWidth: 48,
    gap: 4,
  },

  startTime: {
    color: GOLD,
    fontSize: 18,
    fontWeight: '900',
  },

  endTime: {
    color: MUTED,
    fontSize: 12,
  },

  statusLine: {
    width: 3,
    alignSelf: 'stretch',
    borderRadius: 4,
  },

  flex: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  serviceName: {
    color: LIGHT,
    fontSize: 16,
    fontWeight: '800',
  },

  clientName: {
    color: LIGHT,
    fontSize: 14,
  },

  accountType: {
    fontSize: 10,
    fontWeight: '700',
  },

  statusText: {
    fontSize: 12,
    fontWeight: '800',
  },

  price: {
    color: GOLD,
    fontSize: 14,
    fontWeight: '800',
  },

  divider: {
    height: 1,
    backgroundColor: '#333333',
  },

  appointmentFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },

  primaryButton: {
    minHeight: 48,
    padding: 14,
    backgroundColor: GOLD,
    borderRadius: 6,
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
    minHeight: 44,
    padding: 12,
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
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
    padding: 40,
    alignItems: 'center',
    gap: 15,
  },

  errorBox: {
    backgroundColor: '#241616',
    borderWidth: 1,
    borderColor: '#783838',
    borderRadius: 8,
    padding: 18,
    gap: 14,
  },

  errorText: {
    color: '#F87171',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },

  emptyBox: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 8,
    padding: 30,
    alignItems: 'center',
    gap: 12,
  },

  emptyIcon: {
    color: GOLD,
    fontSize: 36,
    fontWeight: '900',
  },

  emptyTitle: {
    color: LIGHT,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },

  emptyDescription: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },

  modalCard: {
    width: '100%',
    maxWidth: 650,
    maxHeight: '90%',
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 10,
    overflow: 'hidden',
  },

  modalContent: {
    padding: 22,
    gap: 16,
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },

  modalService: {
    color: LIGHT,
    fontSize: 26,
    fontWeight: '900',
  },

  closeText: {
    color: GOLD,
    fontSize: 30,
  },

  detailItem: {
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333333',
    gap: 5,
  },

  detailValue: {
    color: LIGHT,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 22,
  },

  cancellationBox: {
    backgroundColor: '#241616',
    borderWidth: 1,
    borderColor: '#783838',
    borderRadius: 6,
    padding: 14,
    gap: 8,
  },

});