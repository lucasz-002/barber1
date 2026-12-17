import { router, useFocusEffect } from 'expo-router';

import {
  useCallback,
  useEffect,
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
} from 'react-native';

import { DateTime } from 'luxon';

import { BUSINESS_TIMEZONE } from '@/constants/business';

import {
  getBookingSettings,
} from '@/services/availability-api';

import {
  getProfessionalCustomers,
  getProfessionalCustomerHistory,
} from '@/services/professional-customers-api';

import type {
  CustomerSort,
  ProfessionalCustomer,
  ProfessionalCustomersResult,
  ProfessionalCustomerHistoryItem,
} from '@/types/professional-customer';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

const PAGE_SIZE = 20;

const SORT_OPTIONS: {
  value: CustomerSort;
  label: string;
}[] = [
  { value: 'recent', label: 'Mais recentes' },
  { value: 'frequency', label: 'Mais frequentes' },
  { value: 'name', label: 'Nome' },
];

function formatDate(
  value: string,
  timezone: string
) {
  return DateTime.fromISO(value)
    .setZone(timezone)
    .toFormat('dd/MM/yyyy');
}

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

function getInitials(name: string) {
  return name.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0]?.toUpperCase())
    .join('');
}

interface ActionButtonProps {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}

function ActionButton({
  label,
  onPress,
  secondary = false,
  disabled = false,
}: ActionButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        secondary && styles.secondaryButton,
        disabled && styles.disabled,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          secondary && styles.secondaryText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

interface PaginationProps {
  page: number;
  total: number;
  onChange: (page: number) => void;
}

function Pagination({
  page,
  total,
  onChange,
}: PaginationProps) {

  const pages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  );

  if (total === 0) return null;

  return (
    <View style={styles.pagination}>

      <ActionButton
        label="ANTERIOR"
        secondary
        disabled={page === 0}
        onPress={() => onChange(page - 1)}
      />

      <Text style={styles.muted}>
        {page + 1} / {pages}
      </Text>

      <ActionButton
        label="PRÓXIMA"
        secondary
        disabled={page + 1 >= pages}
        onPress={() => onChange(page + 1)}
      />

    </View>
  );
}

interface CustomerHistoryProps {
  customer: ProfessionalCustomer;
  timezone: string;
  onClose: () => void;
}

function CustomerHistory({
  customer,
  timezone,
  onClose,
}: CustomerHistoryProps) {

  const [items, setItems] =
    useState<ProfessionalCustomerHistoryItem[]>([]);

  const [page, setPage] = useState(0);

  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [reloadKey, setReloadKey] = useState(0);

useEffect(() => {
  let active = true;
  let returningToFirstPage = false;

  void reloadKey;

  getProfessionalCustomerHistory(
    customer.customer_id,
    PAGE_SIZE,
    page * PAGE_SIZE
  )
    .then(data => {
      if (!active) return;

      if (data.length === 0 && page > 0) {
        returningToFirstPage = true;
        setItems([]);
        setTotal(0);
        setPage(0);
        return;
      }

      setItems(data);
      setTotal(data[0]?.total_count ?? 0);
      setError('');
    })
    .catch(err => {
      if (!active) return;

      setItems([]);
      setTotal(0);
      setError(getErrorMessage(err));
    })
    .finally(() => {
      if (active && !returningToFirstPage) {
        setLoading(false);
      }
    });

  return () => {
    active = false;
  };

}, [customer.customer_id, page, reloadKey]);

  return (
    <View style={styles.modalContent}>

      <View style={styles.rowBetween}>

        <Text style={styles.sectionTitle}>
          Histórico do cliente
        </Text>

        <Pressable
          accessibilityLabel="Fechar histórico"
          onPress={onClose}
        >
          <Text style={styles.closeText}>×</Text>
        </Pressable>

      </View>

      <Text style={styles.customerName}>
        {customer.full_name}
      </Text>

      <Text style={styles.muted}>
        {customer.phone || 'Telefone não informado'}
      </Text>

      <ScrollView
        style={styles.modalScroll}
        contentContainerStyle={styles.modalList}
      >

        {loading ? (

          <ActivityIndicator
            size="large"
            color={GOLD}
          />

        ) : error ? (

          <View style={styles.panel}>

            <Text style={styles.error}>
              {error}
            </Text>

            <ActionButton
              label="TENTAR NOVAMENTE"
              onPress={() => {
                setLoading(true);
                setReloadKey(value => value + 1);
              }}
            />

          </View>

        ) : (

          <>

            <Text style={styles.muted}>
              {total} atendimento(s) concluído(s)
            </Text>

            {items.length === 0 && (
              <Text style={styles.muted}>
                Nenhum atendimento encontrado.
              </Text>
            )}

            {items.map(item => (

              <View
                key={item.id}
                style={styles.historyCard}
              >

                <View style={styles.rowBetween}>

                  <Text style={styles.serviceName}>
                    {item.service_name}
                  </Text>

                  <Text style={styles.completed}>
                    CONCLUÍDO
                  </Text>

                </View>

                <Text style={styles.muted}>
                  {formatDate(
                    item.starts_at,
                    timezone
                  )}
                  {' • '}
                  {item.duration_minutes} min
                </Text>

                <Text style={styles.gold}>
                  {formatCurrency(item.service_price)}
                </Text>

              </View>

            ))}

            <Pagination
              page={page}
              total={total}
              onChange={value => {
                setLoading(true);
                setPage(value);
              }}
            />

          </>

        )}

      </ScrollView>

      <ActionButton
        label="FECHAR HISTÓRICO"
        onPress={onClose}
      />

    </View>
  );
}

export default function ProfessionalCustomersScreen() {

  const [timezone, setTimezone] =
    useState(BUSINESS_TIMEZONE);

  const [result, setResult] =
    useState<ProfessionalCustomersResult | null>(
      null
    );

  const [search, setSearch] = useState('');

  const [appliedSearch, setAppliedSearch] =
    useState('');

  const [sort, setSort] =
    useState<CustomerSort>('recent');

  const [recurring, setRecurring] =
    useState(false);

  const [page, setPage] = useState(0);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [reloadKey, setReloadKey] = useState(0);

  const [selected, setSelected] =
    useState<ProfessionalCustomer | null>(null);

  useFocusEffect(
    useCallback(() => {

      let active = true;
      void reloadKey;

      const timer = setTimeout(async () => {

        setLoading(true);
        setError('');

        try {

          const [settings, data] =
            await Promise.all([

              getBookingSettings(),

              getProfessionalCustomers({
                search: appliedSearch,
                sort,
                recurring,
                limit: PAGE_SIZE,
                offset: page * PAGE_SIZE,
              }),

            ]);

          if (!active) return;

          if (
            data.customers.length === 0 &&
            page > 0
          ) {
            setPage(0);
            return;
          }

          setTimezone(settings.timezone);
          setResult(data);

        } catch (err) {

          if (!active) return;

          setResult(null);
          setError(getErrorMessage(err));

        } finally {

          if (active) setLoading(false);

        }

      }, 0);

      return () => {
        active = false;
        clearTimeout(timer);
      };

    }, [
      appliedSearch,
      sort,
      recurring,
      page,
      reloadKey,
    ])
  );

  function refresh() {
    setLoading(true);
    setReloadKey(value => value + 1);
  }

  function applySearch() {
  const normalizedSearch = search.trim();

  if (
    normalizedSearch === appliedSearch &&
    page === 0
  ) {
    return;
  }

  setLoading(true);
  setError('');
  setPage(0);
  setAppliedSearch(normalizedSearch);
}

  function clearFilters() {
    setSearch('');
    setAppliedSearch('');
    setSort('recent');
    setRecurring(false);
    setPage(0);
    refresh();
  }

  const summary = result?.summary;

  const indicators = [
    {
      label: 'Clientes atendidos',
      value: summary?.total_customers ?? 0,
    },
    {
      label: 'Clientes recorrentes',
      value: summary?.recurring_customers ?? 0,
    },
    {
      label: 'Atendimentos realizados',
      value: summary?.total_appointments ?? 0,
    },
    {
      label: 'Média por cliente',
      value: (
        summary?.average_appointments ?? 0
      ).toLocaleString('pt-BR', {
        maximumFractionDigits: 1,
      }),
    },
  ];

  return (

    <View style={styles.screen}>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >

        <View style={styles.container}>

          <View style={styles.rowBetween}>

            <Text style={styles.logo}>
              BARBER<Text style={styles.gold}>.</Text>
            </Text>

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

          <Text style={styles.eyebrow}>
            ÁREA PROFISSIONAL
          </Text>

          <Text style={styles.title}>
            Meus clientes
          </Text>

          <Text style={styles.description}>
            Conheça e acompanhe os clientes
            que você já atendeu.
          </Text>

          {!loading && !error && summary && (

            <View style={styles.statsGrid}>

              {indicators.map(item => (

                <View
                  key={item.label}
                  style={styles.statCard}
                >

                  <Text style={styles.muted}>
                    {item.label}
                  </Text>

                  <Text style={styles.statValue}>
                    {item.value}
                  </Text>

                </View>

              ))}

            </View>

          )}

          <View style={styles.panel}>

            <Text style={styles.sectionTitle}>
              Pesquisar clientes
            </Text>

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Nome ou telefone..."
              placeholderTextColor={MUTED}
              returnKeyType="search"
              onSubmitEditing={applySearch}
              maxLength={150}
              style={styles.input}
            />

            <ActionButton
              label="PESQUISAR"
              onPress={applySearch}
            />

            <Text style={styles.label}>
              Ordenar por
            </Text>

            <View style={styles.chipRow}>

              {SORT_OPTIONS.map(item => (

                <Pressable
                  key={item.value}
                  style={[
                    styles.chip,
                    sort === item.value &&
                      styles.activeChip,
                  ]}
                  onPress={() => {

                    if (sort === item.value) return;

                    setLoading(true);
                    setSort(item.value);
                    setPage(0);

                  }}
                >

                  <Text
                    style={[
                      styles.muted,
                      sort === item.value &&
                        styles.gold,
                    ]}
                  >
                    {item.label}
                  </Text>

                </Pressable>

              ))}

            </View>

            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{
                checked: recurring,
              }}
              style={styles.checkboxRow}
              onPress={() => {
                setLoading(true);
                setRecurring(value => !value);
                setPage(0);
              }}
            >

              <View
                style={[
                  styles.checkbox,
                  recurring && styles.activeCheckbox,
                ]}
              >

                {recurring && (
                  <Text style={styles.checkmark}>
                    ✓
                  </Text>
                )}

              </View>

              <Text style={styles.description}>
                Somente clientes recorrentes
              </Text>

            </Pressable>

            <ActionButton
              label="LIMPAR FILTROS"
              secondary
              onPress={clearFilters}
            />

          </View>

          <View style={styles.rowBetween}>

            <Text style={styles.sectionTitle}>
              Carteira de clientes
            </Text>

            <Pressable
              disabled={loading}
              onPress={refresh}
            >
              <Text style={styles.link}>
                ATUALIZAR
              </Text>
            </Pressable>

          </View>

          {loading ? (

            <View style={styles.emptyBox}>

              <ActivityIndicator
                color={GOLD}
                size="large"
              />

              <Text style={styles.muted}>
                Carregando clientes...
              </Text>

            </View>

          ) : error ? (

            <View style={styles.panel}>

              <Text style={styles.error}>
                {error}
              </Text>

              <ActionButton
                label="TENTAR NOVAMENTE"
                onPress={refresh} 
              />

            </View>

          ) : (

            <>

              <Text style={styles.muted}>
                {result?.total_count ?? 0} cliente(s)
              </Text>

              {!result?.customers.length && (

                <View style={styles.emptyBox}>

                  <Text style={styles.sectionTitle}>
                    Nenhum cliente encontrado
                  </Text>

                  <Text style={styles.muted}>
                    Conclua atendimentos ou altere
                    os filtros da pesquisa.
                  </Text>

                </View>

              )}

              {result?.customers.map(item => (

                <View
                  key={item.customer_id}
                  style={styles.customerCard}
                >

                  <View style={styles.customerHeader}>

                    <View style={styles.avatar}>

                      <Text style={styles.avatarText}>
                        {getInitials(item.full_name)}
                      </Text>

                    </View>

                    <View style={styles.flex}>

                      <Text style={styles.customerName}>
                        {item.full_name}
                      </Text>

                      <Text style={styles.muted}>
                        {item.phone ||
                          'Telefone não informado'}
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

                    <View style={styles.countBox}>

                      <Text style={styles.statValue}>
                        {item.total_appointments}
                      </Text>

                      <Text style={styles.muted}>
                        Atendimentos
                      </Text>

                    </View>

                  </View>

                  <View style={styles.divider} />

                  <View style={styles.rowBetween}>

                    <Text style={styles.muted}>
                      Primeiro atendimento
                    </Text>

                    <Text style={styles.detail}>
                      {formatDate(
                        item.first_appointment,
                        timezone
                      )}
                    </Text>

                  </View>

                  <View style={styles.rowBetween}>

                    <Text style={styles.muted}>
                      Último atendimento
                    </Text>

                    <Text style={styles.detail}>
                      {formatDate(
                        item.last_appointment,
                        timezone
                      )}
                    </Text>

                  </View>

                  <View style={styles.rowBetween}>

                    <Text style={styles.muted}>
                      Último serviço
                    </Text>

                    <Text style={styles.detail}>
                      {item.last_service}
                    </Text>

                  </View>

                  {item.total_appointments >= 2 && (

                    <Text style={styles.completed}>
                      CLIENTE RECORRENTE
                    </Text>

                  )}

                  <ActionButton
                    label="VER HISTÓRICO DO CLIENTE"
                    onPress={() => setSelected(item)}
                  />

                </View>

              ))}

              <Pagination
                page={page}
                total={result?.total_count ?? 0}
                onChange={value => {
                  setLoading(true);
                  setPage(value);
                }}
              />

            </>

          )}

          <Text style={styles.footer}>
            BARBER — Área profissional
          </Text>

        </View>

      </ScrollView>

      <Modal
        visible={selected !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelected(null)}
      >

        <View style={styles.modalOverlay}>

          {selected && (

            <CustomerHistory
              key={selected.customer_id}
              customer={selected}
              timezone={timezone}
              onClose={() => setSelected(null)}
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
    gap: 18,
  },

  logo: {
    color: LIGHT,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 2,
  },

  gold: {
    color: GOLD,
    fontWeight: '800',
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

  sectionTitle: {
    color: LIGHT,
    fontSize: 18,
    fontWeight: '800',
    flexShrink: 1,
  },

  description: {
    color: LIGHT,
    fontSize: 14,
    lineHeight: 22,
    flexShrink: 1,
  },

  muted: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 18,
  },

  label: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '700',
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

  statValue: {
    color: GOLD,
    fontSize: 26,
    fontWeight: '900',
  },

  panel: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 10,
    padding: 18,
    gap: 14,
  },

  input: {
    minHeight: 48,
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    paddingHorizontal: 14,
    color: LIGHT,
    fontSize: 14,
  },

  button: {
    minHeight: 44,
    backgroundColor: GOLD,
    borderRadius: 6,
    padding: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },

  buttonText: {
    color: DARK,
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
  },

  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: GOLD,
  },

  secondaryText: {
    color: GOLD,
  },

  disabled: {
    opacity: 0.35,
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
    borderColor: GOLD,
    backgroundColor: '#29251D',
  },

  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },

  activeCheckbox: {
    backgroundColor: GOLD,
  },

  checkmark: {
    color: DARK,
    fontWeight: '900',
  },

  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },

  customerCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 10,
    padding: 16,
    gap: 14,
  },

  customerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#29251D',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    color: GOLD,
    fontSize: 16,
    fontWeight: '900',
  },

  flex: {
    flex: 1,
    minWidth: 110,
    gap: 5,
  },

  customerName: {
    color: LIGHT,
    fontSize: 16,
    fontWeight: '800',
  },

  accountLabel: {
    fontSize: 10,
    fontWeight: '800',
  },

  countBox: {
    alignItems: 'center',
    gap: 4,
  },

  detail: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },

  completed: {
    color: '#4ADE80',
    fontSize: 10,
    fontWeight: '800',
  },

  emptyBox: {
    backgroundColor: CARD,
    borderRadius: 10,
    padding: 28,
    alignItems: 'center',
    gap: 12,
  },

  error: {
    color: '#F87171',
    fontSize: 13,
    lineHeight: 20,
  },

  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 14,
    paddingVertical: 12,
  },

  footer: {
    color: MUTED,
    fontSize: 12,
    textAlign: 'center',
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
    gap: 14,
  },

  closeText: {
    color: GOLD,
    fontSize: 30,
  },

  modalScroll: {
    flexShrink: 1,
  },

  modalList: {
    gap: 12,
    paddingBottom: 10,
  },

  historyCard: {
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 8,
    padding: 14,
    gap: 10,
  },

  serviceName: {
    color: LIGHT,
    fontSize: 14,
    fontWeight: '800',
    flexShrink: 1,
  },

});