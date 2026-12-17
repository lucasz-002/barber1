import { router, useFocusEffect } from 'expo-router';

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

import { BUSINESS_TIMEZONE } from '@/constants/business';

import { getBookingSettings } from '@/services/availability-api';

import {
  getProfessionalHistory,
  getProfessionalHistorySummary,
} from '@/services/professional-history-api';

import {
  getProfessionalAppointmentHistory,
} from '@/services/professional-appointments-api';

import {
  APPOINTMENT_STATUS_COLORS,
  APPOINTMENT_STATUS_LABELS,
} from '@/types/appointment';

import type {
  AppointmentStatusHistory,
} from '@/types/appointment-history';

import type {
  ProfessionalHistoryItem,
  ProfessionalHistoryStatus,
  ProfessionalHistorySummary,
} from '@/types/professional-history';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

const PAGE_SIZE = 20;

type StatusFilter =
  ProfessionalHistoryStatus | 'all';

type PeriodPreset =
  'week' | 'month' | 'last30' | 'custom';

interface HistoryFilters {

  startDate: string;

  endDate: string;

  status: StatusFilter;

  search: string;

}

const STATUS_FILTERS: {
  value: StatusFilter;
  label: string;
}[] = [

  { value: 'all', label: 'Todos' },

  { value: 'completed', label: 'Concluídos' },

  { value: 'cancelled', label: 'Cancelados' },

  { value: 'no_show', label: 'Ausências' },

];

const PERIOD_FILTERS: {
  value: PeriodPreset;
  label: string;
}[] = [

  { value: 'week', label: 'Esta semana' },

  { value: 'month', label: 'Este mês' },

  { value: 'last30', label: 'Últimos 30 dias' },

  { value: 'custom', label: 'Personalizado' },

];

function formatCurrency(value: number) {

  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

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

  return 'Não foi possível realizar a consulta.';

}

function formatDate(
  value: string,
  timezone: string
) {

  return DateTime.fromISO(value, {
    setZone: true,
  })

    .setZone(timezone)

    .toFormat('dd/MM/yyyy');

}

function formatTime(
  value: string,
  timezone: string
) {

  return DateTime.fromISO(value, {
    setZone: true,
  })

    .setZone(timezone)

    .toFormat('HH:mm');

}

function formatDateTime(
  value: string,
  timezone: string
) {

  return DateTime.fromISO(value, {
    setZone: true,
  })

    .setZone(timezone)

    .toFormat("dd/MM/yyyy 'às' HH:mm");

}

function maskDate(value: string) {

  const digits = value
    .replace(/\D/g, '')
    .slice(0, 8);

  if (digits.length <= 4) {
    return digits;
  }

  if (digits.length <= 6) {

    return (
      digits.slice(0, 4) +
      '-' +
      digits.slice(4)
    );

  }

  return (
    digits.slice(0, 4) +
    '-' +
    digits.slice(4, 6) +
    '-' +
    digits.slice(6)
  );

}

function getPresetDates(
  preset: Exclude<PeriodPreset, 'custom'>,
  timezone: string
) {

  const today = DateTime.now()
    .setZone(timezone);

  let start = today;

  if (preset === 'week') {

    start = today.startOf('week');

  }

  if (preset === 'month') {

    start = today.startOf('month');

  }

  if (preset === 'last30') {

    start = today.minus({ days: 29 });

  }

  return {

    startDate: start.toFormat('yyyy-MM-dd'),

    endDate: today.toFormat('yyyy-MM-dd'),

  };

}

function validatePeriod(
  startDate: string,
  endDate: string,
  timezone: string
) {

  const pattern = /^\d{4}-\d{2}-\d{2}$/;

  if (
    !pattern.test(startDate) ||
    !pattern.test(endDate)
  ) {

    throw new Error(
      'Informe as datas no formato AAAA-MM-DD.'
    );

  }

  const start = DateTime.fromISO(startDate, {
    zone: timezone,
  }).startOf('day');

  const end = DateTime.fromISO(endDate, {
    zone: timezone,
  }).startOf('day');

  if (!start.isValid || !end.isValid) {

    throw new Error(
      'Informe datas válidas.'
    );

  }

  if (end.toMillis() < start.toMillis()) {

    throw new Error(
      'A data final não pode ser anterior à inicial.'
    );

  }

  const exclusiveEnd = end.plus({
    days: 1,
  });

  if (
    exclusiveEnd.toMillis() -
    start.toMillis() >
    366 * 24 * 60 * 60 * 1000
  ) {

    throw new Error(
      'O período máximo de consulta é de 366 dias.'
    );

  }

  const startsAt = start.toUTC().toISO();

  const endsAt = exclusiveEnd.toUTC().toISO();

  if (!startsAt || !endsAt) {

    throw new Error(
      'Não foi possível converter o período.'
    );

  }

  return {

    startsAt,

    endsAt,

  };

}

interface StatCardProps {

  label: string;

  value: string | number;

  color?: string;

}

function StatCard({
  label,
  value,
  color = GOLD,
}: StatCardProps) {

  return (

    <View style={styles.statCard}>

      <Text style={styles.statLabel}>
        {label}
      </Text>

      <Text
        style={[
          styles.statValue,
          { color },
        ]}
      >
        {value}
      </Text>

    </View>

  );

}

interface HistoryDetailsProps {

  appointment: ProfessionalHistoryItem;

  timezone: string;

  onClose: () => void;

}

function HistoryDetails({
  appointment,
  timezone,
  onClose,
}: HistoryDetailsProps) {

  const [history, setHistory] =
    useState<AppointmentStatusHistory[]>([]);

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

      getProfessionalAppointmentHistory(
        appointment.id
      )

        .then((data) => {

          if (!active) return;

          setHistory(data);
          setError('');

        })

        .catch((err) => {

          if (!active) return;

          setError(
            getErrorMessage(err)
          );

        })

        .finally(() => {

          if (active) {
            setLoading(false);
          }

        });

      return () => {
        active = false;
      };

    }, [appointment.id, reloadKey])

  );

  function reloadHistory() {

    setLoading(true);
    setError('');

    setReloadKey(
      (value) => value + 1
    );

  }

  const details = [

    {
      label: 'Cliente',
      value: appointment.client_name,
    },

    {
      label: 'Tipo de cliente',
      value: appointment.client_id
        ? 'Cliente com conta'
        : 'Cliente sem conta',
    },

    {
      label: 'Telefone',
      value: appointment.client_phone
        || 'Não informado',
    },

    {
      label: 'Serviço',
      value: appointment.service_name,
    },

    {
      label: 'Data agendada',
      value: formatDate(
        appointment.starts_at,
        timezone
      ),
    },

    {
      label: 'Horário previsto',
      value:
        formatTime(
          appointment.starts_at,
          timezone
        ) +
        ' — ' +
        formatTime(
          appointment.ends_at,
          timezone
        ),
    },

    {
      label: 'Duração prevista',
      value:
        appointment.duration_minutes +
        ' minutos',
    },

    {
      label: 'Valor registrado',
      value: formatCurrency(
        appointment.service_price
      ),
    },

    {
      label: 'Reserva criada em',
      value: formatDateTime(
        appointment.created_at,
        timezone
      ),
    },

  ];

  return (

    <View style={styles.modalContent}>

      <View style={styles.modalHeader}>

        <Text style={styles.sectionTitle}>
          Detalhes do atendimento
        </Text>

        <Pressable
          accessibilityLabel="Fechar detalhes"
          onPress={onClose}
        >

          <Text style={styles.closeText}>
            ×
          </Text>

        </Pressable>

      </View>

      <ScrollView
        style={styles.modalScroll}
        contentContainerStyle={
          styles.modalScrollContent
        }
      >

        <Text
          style={[
            styles.statusText,
            {
              color:
                APPOINTMENT_STATUS_COLORS[
                  appointment.status
                ],
            },
          ]}
        >

          {
            APPOINTMENT_STATUS_LABELS[
              appointment.status
            ]
          }

        </Text>

        {details.map((item) => (

          <View
            key={item.label}
            style={styles.detailRow}
          >

            <Text style={styles.muted}>
              {item.label}
            </Text>

            <Text style={styles.detailValue}>
              {item.value}
            </Text>

          </View>

        ))}

        {appointment.client_notes && (

          <View style={styles.infoBox}>

            <Text style={styles.smallTitle}>
              Observações do cliente
            </Text>

            <Text style={styles.description}>
              {appointment.client_notes}
            </Text>

          </View>

        )}

        {appointment.status === 'cancelled' && (

          <View style={styles.errorBox}>

            <Text style={styles.smallTitle}>
              Informações do cancelamento
            </Text>

            <Text style={styles.description}>

              Motivo:{' '}

              {appointment.cancellation_reason
                || 'Não informado'}

            </Text>

            {appointment.cancelled_at && (

              <Text style={styles.muted}>

                {formatDateTime(
                  appointment.cancelled_at,
                  timezone
                )}

              </Text>

            )}

          </View>

        )}

        <View style={styles.infoBox}>

          <Text style={styles.muted}>

            Este atendimento possui um status
            final e não pode ser alterado.

          </Text>

        </View>

        <View style={styles.divider} />

        <View style={styles.sectionHeader}>

          <Text style={styles.sectionTitle}>
            Histórico de alterações
          </Text>

          <Pressable
            disabled={loading}
            onPress={reloadHistory}
          >

            <Text style={styles.link}>
              ATUALIZAR
            </Text>

          </Pressable>

        </View>

        {loading && (

          <ActivityIndicator
            color={GOLD}
            size="large"
          />

        )}

        {!loading && error ? (

          <View style={styles.errorBox}>

            <Text style={styles.errorText}>
              {error}
            </Text>

            <Pressable onPress={reloadHistory}>

              <Text style={styles.link}>
                TENTAR NOVAMENTE
              </Text>

            </Pressable>

          </View>

        ) : null}

        {!loading &&
          !error &&
          history.length === 0 && (

            <Text style={styles.muted}>
              Nenhuma alteração registrada.
            </Text>

          )}

        {!loading &&
          !error &&
          history.map((item) => (

            <View
              key={item.id}
              style={styles.historyItem}
            >

              <View
                style={[
                  styles.historyDot,
                  {
                    backgroundColor:
                      APPOINTMENT_STATUS_COLORS[
                        item.new_status
                      ],
                  },
                ]}
              />

              <View style={styles.historyContent}>

                {item.previous_status && (

                  <Text style={styles.muted}>

                    {
                      APPOINTMENT_STATUS_LABELS[
                        item.previous_status
                      ]
                    }

                    {' →'}

                  </Text>

                )}

                <Text
                  style={[
                    styles.smallTitle,
                    {
                      color:
                        APPOINTMENT_STATUS_COLORS[
                          item.new_status
                        ],
                    },
                  ]}
                >

                  {
                    APPOINTMENT_STATUS_LABELS[
                      item.new_status
                    ]
                  }

                </Text>

                <Text style={styles.description}>

                  Responsável:{' '}

                  {item.changed_by_name
                    || 'Não informado'}

                </Text>

                <Text style={styles.muted}>

                  {formatDateTime(
                    item.created_at,
                    timezone
                  )}

                </Text>

                {item.reason && (

                  <Text style={styles.description}>

                    Motivo: {item.reason}

                  </Text>

                )}

              </View>

            </View>

          ))}

      </ScrollView>

      <Pressable
        style={styles.primaryButton}
        onPress={onClose}
      >

        <Text style={styles.primaryText}>
          FECHAR DETALHES
        </Text>

      </Pressable>

    </View>

  );

}

export default function ProfessionalHistoryScreen() {

  const { width } = useWindowDimensions();

  const isWide = width >= 850;

  const [timezone, setTimezone] =
    useState(BUSINESS_TIMEZONE);

  const [settingsReady, setSettingsReady] =
    useState(false);

  const [settingsError, setSettingsError] =
    useState('');

  const [settingsReloadKey, setSettingsReloadKey] =
    useState(0);

  const [preset, setPreset] =
    useState<PeriodPreset>('month');

  const [startDate, setStartDate] =
    useState('');

  const [endDate, setEndDate] =
    useState('');

  const [status, setStatus] =
    useState<StatusFilter>('all');

  const [search, setSearch] =
    useState('');

  const [appliedFilters, setAppliedFilters] =
    useState<HistoryFilters | null>(null);

  const [appointments, setAppointments] =
    useState<ProfessionalHistoryItem[]>([]);

  const [summary, setSummary] =
    useState<ProfessionalHistorySummary | null>(
      null
    );

  const [selectedAppointment, setSelectedAppointment] =
    useState<ProfessionalHistoryItem | null>(
      null
    );

  const [page, setPage] =
    useState(0);

  const [totalCount, setTotalCount] =
    useState(0);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  const [validationError, setValidationError] =
    useState('');

  const [reloadKey, setReloadKey] =
    useState(0);

  // CARREGAR CONFIGURAÇÕES

  useFocusEffect(

    useCallback(() => {

      if (settingsReady) return;

      let active = true;

      void settingsReloadKey;

      getBookingSettings()

        .then((settings) => {

          if (!active) return;

          const dates = getPresetDates(
            'month',
            settings.timezone
          );

          setTimezone(settings.timezone);

          setStartDate(dates.startDate);

          setEndDate(dates.endDate);

          setAppliedFilters({

            ...dates,

            status: 'all',

            search: '',

          });

          setSettingsError('');

          setSettingsReady(true);

        })

        .catch((err) => {

          if (!active) return;

          setSettingsError(
            getErrorMessage(err)
          );

          setLoading(false);

        });

      return () => {
        active = false;
      };

    }, [settingsReady, settingsReloadKey])

  );

  // CARREGAR HISTÓRICO E INDICADORES

  useFocusEffect(

    useCallback(() => {

      if (
        !settingsReady ||
        !appliedFilters
      ) {
        return;
      }

      let active = true;
      let returningToFirstPage = false;
      void reloadKey;

      const timer = setTimeout(async () => {

        setLoading(true);
        setError('');

        try {

          const period = validatePeriod(

            appliedFilters.startDate,

            appliedFilters.endDate,

            timezone

          );

          const [items, indicators] =
            await Promise.all([

              getProfessionalHistory({

                ...period,

                status:
                  appliedFilters.status,

                search:
                  appliedFilters.search,

                limit: PAGE_SIZE,

                offset: page * PAGE_SIZE,

              }),

              getProfessionalHistorySummary(
                period
              ),

            ]);

          if (!active) return;

          // Se a página deixou de existir,
          // voltar para a primeira página.

          if (items.length === 0 && page > 0) {
            returningToFirstPage = true;
            setAppointments([]);
            setTotalCount(0);
            setPage(0);
            return;
          }

          setAppointments(items);

          setSummary(indicators);

          setTotalCount(
            items[0]?.total_count ?? 0
          );

        } catch (err) {

          if (!active) return;

          setAppointments([]);

          setSummary(null);

          setTotalCount(0);

          setError(
            getErrorMessage(err)
          );

        } finally {
        if (active && !returningToFirstPage) {
          setLoading(false);
        }
      }

      }, 0);

      return () => {

        active = false;

        clearTimeout(timer);

      };

    }, [

      settingsReady,

      appliedFilters,

      timezone,

      page,

      reloadKey,

    ])

  );

  // FILTROS

  function selectPreset(value: PeriodPreset) {

    setPreset(value);

    setValidationError('');

    if (value === 'custom') {
      return;
    }

    const dates = getPresetDates(
      value,
      timezone
    );

    setStartDate(dates.startDate);

    setEndDate(dates.endDate);

  }

  function applyFilters() {
  try {
    validatePeriod(
      startDate,
      endDate,
      timezone
    );

    setValidationError('');

    const normalizedSearch = search.trim();

    if (
      appliedFilters &&
      appliedFilters.startDate === startDate &&
      appliedFilters.endDate === endDate &&
      appliedFilters.status === status &&
      appliedFilters.search === normalizedSearch &&
      page === 0
    ) {
      return;
    }

    setSelectedAppointment(null);
    setPage(0);
    setLoading(true);
    setError('');

    setAppliedFilters({
      startDate,
      endDate,
      status,
      search: normalizedSearch,
    });

  } catch (err) {
    setValidationError(
      getErrorMessage(err)
    );
  }
}

  function clearFilters() {

    const dates = getPresetDates(
      'month',
      timezone
    );

    setPreset('month');

    setStartDate(dates.startDate);

    setEndDate(dates.endDate);

    setStatus('all');

    setSearch('');

    setValidationError('');

    setSelectedAppointment(null);

    setPage(0);

    setLoading(true);

    setAppliedFilters({

      ...dates,

      status: 'all',

      search: '',

    });

  }

  function refreshHistory() {

    setLoading(true);

    setError('');

    setReloadKey(
      (value) => value + 1
    );

  }

  function retrySettings() {

    setSettingsError('');

    setLoading(true);

    setSettingsReloadKey(
      (value) => value + 1
    );

  }

  // PAGINAÇÃO

  const totalPages = Math.max(
    1,
    Math.ceil(totalCount / PAGE_SIZE)
  );

  function changePage(nextPage: number) {

    if (
      loading ||
      nextPage < 0 ||
      nextPage >= totalPages
    ) {
      return;
    }

    setLoading(true);

    setSelectedAppointment(null);

    setPage(nextPage);

  }

  const completionRate =

    summary &&
    summary.total_appointments > 0

      ? (

          summary.completed_appointments /

          summary.total_appointments

        ) * 100

      : 0;

  const hasPendingFilters =

    appliedFilters !== null && (

      startDate !==
        appliedFilters.startDate ||

      endDate !==
        appliedFilters.endDate ||

      status !==
        appliedFilters.status ||

      search.trim() !==
        appliedFilters.search

    );

  return (

    <View style={styles.screen}>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={
          styles.scrollContent
        }
      >

        <View style={styles.container}>

          {/* CABEÇALHO */}

          <View style={styles.header}>

            <Pressable
              onPress={() =>
                router.replace('/profissional')
              }
            >

              <Text style={styles.logo}>

                BARBER

                <Text style={styles.gold}>
                  .
                </Text>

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

          <View style={styles.divider} />

          {/* INTRODUÇÃO */}

          <View style={styles.intro}>

            <Text style={styles.eyebrow}>
              ÁREA PROFISSIONAL
            </Text>

            <Text style={styles.title}>
              Histórico de atendimentos
            </Text>

            <Text style={styles.description}>

              Consulte seus atendimentos
              finalizados, acompanhe seus
              indicadores e visualize os
              detalhes de cada serviço.

            </Text>

          </View>

          {!settingsReady && (

            <View style={styles.panel}>

              {settingsError ? (

                <>

                  <Text style={styles.errorText}>
                    {settingsError}
                  </Text>

                  <Pressable
                    style={styles.primaryButton}
                    onPress={retrySettings}
                  >

                    <Text style={styles.primaryText}>
                      TENTAR NOVAMENTE
                    </Text>

                  </Pressable>

                </>

              ) : (

                <View style={styles.loadingBox}>

                  <ActivityIndicator
                    color={GOLD}
                    size="large"
                  />

                  <Text style={styles.muted}>
                    Carregando configurações...
                  </Text>

                </View>

              )}

            </View>

          )}

          {settingsReady && (

            <>

              {/* FILTROS */}

              <View style={styles.panel}>

                <Text style={styles.sectionTitle}>
                  Período de consulta
                </Text>

                <View style={styles.chipRow}>

                  {PERIOD_FILTERS.map((item) => (

                    <Pressable
                      key={item.value}
                      style={[
                        styles.chip,
                        preset === item.value &&
                          styles.activeChip,
                      ]}
                      onPress={() =>
                        selectPreset(item.value)
                      }
                    >

                      <Text
                        style={[
                          styles.chipText,
                          preset === item.value &&
                            styles.activeChipText,
                        ]}
                      >

                        {item.label}

                      </Text>

                    </Pressable>

                  ))}

                </View>

                <View
                  style={[
                    styles.dateRow,
                    isWide &&
                      styles.dateRowWide,
                  ]}
                >

                  <View style={styles.field}>

                    <Text style={styles.label}>
                      Data inicial
                    </Text>

                    <TextInput
                      value={startDate}
                      onChangeText={(value) => {

                        setPreset('custom');

                        setStartDate(
                          maskDate(value)
                        );

                        setValidationError('');

                      }}
                      placeholder="AAAA-MM-DD"
                      placeholderTextColor={MUTED}
                      keyboardType="numeric"
                      maxLength={10}
                      style={styles.input}
                    />

                  </View>

                  <View style={styles.field}>

                    <Text style={styles.label}>
                      Data final
                    </Text>

                    <TextInput
                      value={endDate}
                      onChangeText={(value) => {

                        setPreset('custom');

                        setEndDate(
                          maskDate(value)
                        );

                        setValidationError('');

                      }}
                      placeholder="AAAA-MM-DD"
                      placeholderTextColor={MUTED}
                      keyboardType="numeric"
                      maxLength={10}
                      style={styles.input}
                    />

                  </View>

                </View>

                <Text style={styles.muted}>

                  Consulte períodos de até
                  366 dias.

                </Text>

                <View style={styles.divider} />

                <Text style={styles.sectionTitle}>
                  Filtrar atendimentos
                </Text>

                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Cliente, telefone ou serviço..."
                  placeholderTextColor={MUTED}
                  maxLength={150}
                  returnKeyType="search"
                  onSubmitEditing={applyFilters}
                  style={styles.input}
                />

                <View style={styles.chipRow}>

                  {STATUS_FILTERS.map((item) => (

                    <Pressable
                      key={item.value}
                      style={[
                        styles.chip,
                        status === item.value &&
                          styles.activeChip,
                      ]}
                      onPress={() =>
                        setStatus(item.value)
                      }
                    >

                      <Text
                        style={[
                          styles.chipText,
                          status === item.value &&
                            styles.activeChipText,
                        ]}
                      >

                        {item.label}

                      </Text>

                    </Pressable>

                  ))}

                </View>

                {validationError ? (

                  <View style={styles.errorBox}>

                    <Text style={styles.errorText}>
                      {validationError}
                    </Text>

                  </View>

                ) : null}

                {hasPendingFilters && (

                  <Text style={styles.warning}>

                    Existem filtros ainda
                    não aplicados.

                  </Text>

                )}

                <View style={styles.buttonRow}>

                  <Pressable
                    style={styles.secondaryButton}
                    onPress={clearFilters}
                  >

                    <Text style={styles.secondaryText}>
                      LIMPAR FILTROS
                    </Text>

                  </Pressable>

                  <Pressable
                    style={styles.primaryButton}
                    onPress={applyFilters}
                  >

                    <Text style={styles.primaryText}>
                      APLICAR FILTROS
                    </Text>

                  </Pressable>

                </View>

              </View>

              {/* PERÍODO APLICADO */}

              {appliedFilters && (

                <View style={styles.sectionHeader}>

                  <View style={styles.flex}>

                    <Text style={styles.muted}>
                      Período consultado
                    </Text>

                    <Text style={styles.smallTitle}>

                      {formatDate(
                        appliedFilters.startDate,
                        timezone
                      )}

                      {' — '}

                      {formatDate(
                        appliedFilters.endDate,
                        timezone
                      )}

                    </Text>

                  </View>

                  <Pressable
                    disabled={loading}
                    onPress={refreshHistory}
                  >

                    <Text style={styles.link}>
                      ATUALIZAR
                    </Text>

                  </Pressable>

                </View>

              )}

              {/* CARREGAMENTO */}

              {loading && (

                <View style={styles.loadingBox}>

                  <ActivityIndicator
                    color={GOLD}
                    size="large"
                  />

                  <Text style={styles.muted}>
                    Carregando histórico...
                  </Text>

                </View>

              )}

              {/* ERRO */}

              {!loading && error ? (

                <View style={styles.errorBox}>

                  <Text style={styles.errorText}>
                    {error}
                  </Text>

                  <Pressable
                    onPress={refreshHistory}
                  >

                    <Text style={styles.link}>
                      TENTAR NOVAMENTE
                    </Text>

                  </Pressable>

                </View>

              ) : null}

              {/* INDICADORES */}

              {!loading && !error && summary && (

                <>

                  <Text style={styles.sectionTitle}>
                    Resumo do período
                  </Text>

                  <Text style={styles.muted}>

                    Os indicadores consideram todo
                    o período, independentemente
                    dos filtros de pesquisa e status.

                  </Text>

                  <View style={styles.statsGrid}>

                    <StatCard
                      label="Finalizados"
                      value={
                        summary.total_appointments
                      }
                      color={LIGHT}
                    />

                    <StatCard
                      label="Concluídos"
                      value={
                        summary.completed_appointments
                      }
                      color="#4ADE80"
                    />

                    <StatCard
                      label="Cancelados"
                      value={
                        summary.cancelled_appointments
                      }
                      color="#F87171"
                    />

                    <StatCard
                      label="Ausências"
                      value={
                        summary.no_show_appointments
                      }
                      color={MUTED}
                    />

                  </View>

                  <View
                    style={[
                      styles.financialGrid,
                      isWide &&
                        styles.financialGridWide,
                    ]}
                  >

                    <StatCard
                      label="Valor dos serviços concluídos"
                      value={formatCurrency(
                        summary.completed_service_value
                      )}
                    />

                    <StatCard
                      label="Taxa de conclusão"
                      value={
                        completionRate.toFixed(1) +
                        '%'
                      }
                      color="#4ADE80"
                    />

                    <StatCard
                      label="Horas previstas dos serviços concluídos"
                      value={
                        (
                          summary.completed_duration_minutes /
                          60
                        ).toFixed(1) + ' h'
                      }
                    />

                  </View>

                  <View style={styles.infoBox}>

                    <Text style={styles.muted}>

                      Os valores apresentados
                      representam os preços
                      registrados nos atendimentos
                      concluídos, e não pagamentos
                      recebidos ou comissões.

                    </Text>

                  </View>

                </>

              )}

              {/* LISTAGEM */}

              {!loading && !error && (

                <>

                  <View style={styles.sectionHeader}>

                    <Text style={styles.sectionTitle}>
                      Atendimentos
                    </Text>

                    <Text style={styles.muted}>

                      {totalCount} registro(s)

                    </Text>

                  </View>

                  {appointments.length === 0 && (

                    <View style={styles.emptyBox}>

                      <Text style={styles.sectionTitle}>

                        Nenhum atendimento encontrado

                      </Text>

                      <Text style={styles.emptyText}>

                        Altere o período ou os
                        filtros para realizar uma
                        nova consulta.

                      </Text>

                      <Pressable
                        style={styles.secondaryButton}
                        onPress={clearFilters}
                      >

                        <Text style={styles.secondaryText}>
                          LIMPAR FILTROS
                        </Text>

                      </Pressable>

                    </View>

                  )}

                  {appointments.map((item) => (

                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      style={styles.appointmentCard}
                      onPress={() =>
                        setSelectedAppointment(item)
                      }
                    >

                      <View style={styles.sectionHeader}>

                        <Text style={styles.muted}>

                          {formatDate(
                            item.starts_at,
                            timezone
                          )}

                          {' • '}

                          {formatTime(
                            item.starts_at,
                            timezone
                          )}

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

                      <View style={styles.appointmentMain}>

                        <View style={styles.flex}>

                          <Text style={styles.serviceName}>
                            {item.service_name}
                          </Text>

                          <Text style={styles.clientName}>
                            {item.client_name}
                          </Text>

                          <Text
                            style={[
                              styles.accountLabel,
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

                        </View>

                        <View style={styles.priceBox}>

                          <Text style={styles.price}>
                            {formatCurrency(
                              item.service_price
                            )}
                          </Text>

                          <Text style={styles.muted}>

                            {item.duration_minutes} min

                          </Text>

                        </View>

                      </View>

                      <View style={styles.divider} />

                      <Text style={styles.detailsLink}>
                        VER DETALHES →
                      </Text>

                    </Pressable>

                  ))}

                  {/* PAGINAÇÃO */}

                  {totalCount > 0 && (

                    <View style={styles.pagination}>

                      <Text style={styles.muted}>

                        Exibindo{' '}

                        {page * PAGE_SIZE + 1}

                        {' — '}

                        {Math.min(
                          page * PAGE_SIZE +
                            appointments.length,
                          totalCount
                        )}

                        {' de '}

                        {totalCount}

                      </Text>

                      <View style={styles.paginationRow}>

                        <Pressable
                          disabled={page === 0}
                          style={[
                            styles.pageButton,
                            page === 0 &&
                              styles.disabled,
                          ]}
                          onPress={() =>
                            changePage(page - 1)
                          }
                        >

                          <Text style={styles.secondaryText}>
                            ANTERIOR
                          </Text>

                        </Pressable>

                        <Text style={styles.pageText}>

                          {page + 1} / {totalPages}

                        </Text>

                        <Pressable
                          disabled={
                            page + 1 >= totalPages
                          }
                          style={[
                            styles.pageButton,
                            page + 1 >= totalPages &&
                              styles.disabled,
                          ]}
                          onPress={() =>
                            changePage(page + 1)
                          }
                        >

                          <Text style={styles.secondaryText}>
                            PRÓXIMA
                          </Text>

                        </Pressable>

                      </View>

                    </View>

                  )}

                </>

              )}

            </>

          )}

          <View style={styles.footer}>

            <Text style={styles.muted}>
              BARBER — Área profissional
            </Text>

          </View>

        </View>

      </ScrollView>

      {/* MODAL DE DETALHES */}

      <Modal
        visible={selectedAppointment !== null}
        transparent
        animationType="fade"
        onRequestClose={() =>
          setSelectedAppointment(null)
        }
      >

        <View style={styles.modalOverlay}>

          {selectedAppointment && (

            <HistoryDetails
              key={selectedAppointment.id}
              appointment={selectedAppointment}
              timezone={timezone}
              onClose={() =>
                setSelectedAppointment(null)
              }
            />

          )}

        </View>

      </Modal>

    </View>

  );

}

const styles = StyleSheet.create({

  screen: {
    flex: 1,
    backgroundColor: DARK,
  },

  scrollContent: {
    flexGrow: 1,
    padding: 20,
  },

  container: {
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
    gap: 20,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
    paddingVertical: 12,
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
  },

  divider: {
    height: 1,
    backgroundColor: '#333333',
  },

  intro: {
    gap: 12,
    paddingVertical: 12,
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

  description: {
    color: LIGHT,
    fontSize: 14,
    lineHeight: 22,
  },

  muted: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 18,
  },

  panel: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 12,
    padding: 18,
    gap: 16,
  },

  sectionTitle: {
    color: LIGHT,
    fontSize: 18,
    fontWeight: '800',
  },

  smallTitle: {
    color: LIGHT,
    fontSize: 14,
    fontWeight: '800',
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },

  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  chip: {
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },

  activeChip: {
    backgroundColor: '#29251D',
    borderColor: GOLD,
  },

  chipText: {
    color: MUTED,
    fontSize: 12,
    fontWeight: '600',
  },

  activeChipText: {
    color: GOLD,
    fontWeight: '800',
  },

  dateRow: {
    gap: 12,
  },

  dateRowWide: {
    flexDirection: 'row',
  },

  field: {
    flex: 1,
    gap: 8,
  },

  label: {
    color: LIGHT,
    fontSize: 12,
    fontWeight: '700',
  },

  input: {
    minHeight: 48,
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: LIGHT,
    fontSize: 14,
  },

  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  primaryButton: {
    flexGrow: 1,
    minHeight: 46,
    backgroundColor: GOLD,
    borderRadius: 6,
    padding: 14,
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
    flexGrow: 1,
    minHeight: 46,
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  secondaryText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },

  warning: {
    color: GOLD,
    fontSize: 12,
    lineHeight: 18,
  },

  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 14,
  },

  errorBox: {
    backgroundColor: '#241616',
    borderWidth: 1,
    borderColor: '#783838',
    borderRadius: 8,
    padding: 16,
    gap: 10,
  },

  errorText: {
    color: '#F87171',
    fontSize: 13,
    lineHeight: 20,
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },

  statCard: {
    flex: 1,
    minWidth: 130,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 10,
    padding: 18,
    gap: 10,
  },

  statLabel: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 18,
  },

  statValue: {
    fontSize: 25,
    fontWeight: '900',
  },

  financialGrid: {
    gap: 12,
  },

  financialGridWide: {
    flexDirection: 'row',
  },

  infoBox: {
    backgroundColor: '#202020',
    borderRadius: 8,
    padding: 14,
    gap: 8,
  },

  appointmentCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 10,
    padding: 16,
    gap: 14,
  },

  appointmentMain: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
  },

  flex: {
    flex: 1,
    gap: 6,
  },

  statusText: {
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },

  serviceName: {
    color: LIGHT,
    fontSize: 17,
    fontWeight: '800',
  },

  clientName: {
    color: MUTED,
    fontSize: 13,
  },

  accountLabel: {
    fontSize: 10,
    fontWeight: '800',
  },

  priceBox: {
    alignItems: 'flex-end',
    gap: 6,
  },

  price: {
    color: GOLD,
    fontSize: 18,
    fontWeight: '900',
  },

  detailsLink: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'right',
  },

  emptyBox: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 10,
    padding: 28,
    alignItems: 'center',
    gap: 16,
  },

  emptyText: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },

  pagination: {
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
  },

  paginationRow: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  flexWrap: 'wrap',
  gap: 14,
},

  pageButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },

  pageText: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '700',
  },

  disabled: {
    opacity: 0.35,
  },

  footer: {
    alignItems: 'center',
    paddingVertical: 24,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },

  modalContent: {
    width: '100%',
    maxWidth: 650,
    maxHeight: '90%',
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 12,
    padding: 18,
    gap: 16,
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },

  closeText: {
    color: GOLD,
    fontSize: 30,
    fontWeight: '600',
  },

  modalScroll: {
    flexShrink: 1,
  },

  modalScrollContent: {
    gap: 14,
    paddingBottom: 8,
  },

  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#333333',
  },

  detailValue: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },

  historyItem: {
    flexDirection: 'row',
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 8,
    padding: 14,
    gap: 12,
  },

  historyDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 5,
  },

  historyContent: {
    flex: 1,
    gap: 6,
  },

});