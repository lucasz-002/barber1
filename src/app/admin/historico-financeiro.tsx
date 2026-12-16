import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { DateTime } from 'luxon';

import {
  styles,
  FinancePage,
  FinanceCard,
  FinanceButton,
  FinanceStat,
  FinanceModal,
  FinanceOptions,
  FinanceLoading,
  FinanceError,
  FinancePagination,
  formatCurrency,
  getErrorMessage,
} from '@/components/finance-ui';

import {
  getFinancialAuditHistory,
} from '@/services/financial-audit-api';

import {
  getBookingSettings,
} from '@/services/availability-api';

import {
  BUSINESS_TIMEZONE,
} from '@/constants/business';

import {
  PAYMENT_METHOD_LABELS,
  EXPENSE_CATEGORY_LABELS,
} from '@/types/finance';

import {
  FINANCIAL_ENTITY_LABELS,
  FINANCIAL_ACTION_LABELS,
  FINANCIAL_ACTION_COLORS,
} from '@/types/financial-audit';

import type {
  FinancialAuditEvent,
  FinancialAuditAction,
  FinancialEntityType,
  FinancialSnapshot,
} from '@/types/financial-audit';

const PAGE_SIZE = 20;

type EntityFilter = FinancialEntityType | 'all';
type ActionFilter = FinancialAuditAction | 'all';

const ENTITY_OPTIONS: {
  value: EntityFilter;
  label: string;
}[] = [
  { value: 'all', label: 'Todas' },
  { value: 'expense', label: 'Despesas' },
  { value: 'service_payment', label: 'Pagamentos' },
];

const ACTION_OPTIONS: {
  value: ActionFilter;
  label: string;
}[] = [
  { value: 'all', label: 'Todas as operações' },
  { value: 'created', label: 'Cadastro' },
  { value: 'updated', label: 'Edição' },
  { value: 'deactivated', label: 'Desativação' },
  { value: 'reactivated', label: 'Reativação' },
  { value: 'registered', label: 'Pagamento' },
  { value: 'reversed', label: 'Estorno' },
];

const EXPENSE_ACTIONS: ActionFilter[] = [
  'all',
  'created',
  'updated',
  'deactivated',
  'reactivated',
];

const PAYMENT_ACTIONS: ActionFilter[] = [
  'all',
  'registered',
  'reversed',
];

const FIELD_LABELS:
  Partial<Record<keyof FinancialSnapshot, string>> = {

  description: 'Descrição',
  category: 'Categoria',
  amount: 'Valor',
  payment_method: 'Forma de pagamento',
  paid_at: 'Data do pagamento',
  notes: 'Observações',
  active: 'Situação',
  version: 'Versão',
  reversed_at: 'Data do estorno',
  reversed_by: 'Responsável pelo estorno (ID)',
  reversal_reason: 'Motivo do estorno',
  appointment_id: 'Agendamento (ID)',
  created_by: 'Autor original (ID)',
  created_at: 'Data de criação',
  updated_at: 'Última atualização',

};

function formatDate(
  value: string,
  timezone: string
) {

  const date = DateTime.fromISO(value)
    .setZone(timezone);

  return date.isValid
    ? date.toFormat('dd/MM/yyyy HH:mm:ss')
    : value;

}

function formatField(
  key: keyof FinancialSnapshot,
  value: unknown,
  timezone: string
): string {

  if (value === null || value === undefined) {
    return '—';
  }

  if (key === 'amount') {
    return formatCurrency(Number(value));
  }

  if (key === 'active') {
    return value ? 'Ativa' : 'Inativa';
  }

  if (key === 'payment_method') {

    return PAYMENT_METHOD_LABELS[
      value as keyof typeof PAYMENT_METHOD_LABELS
    ] ?? String(value);

  }

  if (key === 'category') {

    return EXPENSE_CATEGORY_LABELS[
      value as keyof typeof EXPENSE_CATEGORY_LABELS
    ] ?? String(value);

  }

  if (
    key === 'paid_at' ||
    key === 'created_at' ||
    key === 'updated_at' ||
    key === 'reversed_at'
  ) {
    return formatDate(String(value), timezone);
  }

  return String(value);

}

export default function FinancialAuditScreen() {

  const [items, setItems] =
    useState<FinancialAuditEvent[]>([]);

  const [timezone, setTimezone] =
    useState(BUSINESS_TIMEZONE);

  const [entity, setEntity] =
    useState<EntityFilter>('all');

  const [action, setAction] =
    useState<ActionFilter>('all');

  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selected, setSelected] =
    useState<FinancialAuditEvent | null>(null);

  const [onlyChanged, setOnlyChanged] =
    useState(true);

  const [entityId, setEntityId] =
    useState<string | undefined>(undefined);

  useFocusEffect(
    useCallback(() => {

      let active = true;
      void reloadKey;

      const timer = setTimeout(async () => {

        setLoading(true);
        setError('');

        try {

          const [settings, result] =
            await Promise.all([

              getBookingSettings(),

              getFinancialAuditHistory({
                limit: PAGE_SIZE,
                offset: page * PAGE_SIZE,
                entityType:
                  entity === 'all'
                    ? undefined
                    : entity,
                action:
                  action === 'all'
                    ? undefined
                    : action,
                entityId,
              }),

            ]);

          if (!active) return;

          if (
            result.items.length === 0 &&
            page > 0
          ) {
            setPage(0);
            return;
          }

          setTimezone(settings.timezone);
          setItems(result.items);
          setTotal(result.total);

        } catch (err) {

          if (!active) return;

          setItems([]);
          setTotal(0);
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
      entity,
      action,
      page,
      reloadKey,
      entityId,
    ])
  );

  function refresh() {

    setLoading(true);
    setReloadKey(value => value + 1);

  }

  function changeEntity(value: EntityFilter) {

    if (value === entity) return;

    setLoading(true);
    setEntity(value);
    setAction('all');
    setEntityId(undefined);
    setPage(0);

  }

  function changeAction(value: ActionFilter) {

    if (value === action) return;

    setLoading(true);
    setAction(value);
    setPage(0);

  }

  function clearFilters() {

    setEntity('all');
    setAction('all');
    setEntityId(undefined);
    setPage(0);
    refresh();

  }

  function openDetails(item: FinancialAuditEvent) {

    setOnlyChanged(true);
    setSelected(item);

  }

  function showEntityHistory(
    item: FinancialAuditEvent
  ) {

    setSelected(null);
    setEntity(item.entity_type);
    setEntityId(item.entity_id);
    setAction('all');
    setPage(0);
    refresh();

  }

  const availableActions =
    ACTION_OPTIONS.filter(option => {

      if (entity === 'expense') {
        return EXPENSE_ACTIONS.includes(option.value);
      }

      if (entity === 'service_payment') {
        return PAYMENT_ACTIONS.includes(option.value);
      }

      return true;

    });

  const detailKeys = selected
    ? Array.from(
        new Set([
          ...Object.keys(
            selected.previous_data ?? {}
          ),
          ...Object.keys(selected.new_data),
        ])
      ) as (keyof FinancialSnapshot)[]
    : [];

  const visibleKeys = detailKeys.filter(key => {

    if (!FIELD_LABELS[key]) return false;

    if (!onlyChanged || !selected?.previous_data) {
      return true;
    }

    return (
      selected.previous_data[key] !==
      selected.new_data[key]
    );

  });

  return (
    <>

      <FinancePage
        title="Histórico financeiro"
        description="Consulte as movimentações e alterações financeiras do estabelecimento."
      >

        {!loading && !error && (

          <View style={styles.grid}>

            <FinanceStat
              label="Eventos encontrados"
              value={total}
            />

          </View>

        )}

        <FinanceCard>

          <Text style={styles.sectionTitle}>
            Filtrar histórico
          </Text>

          <Text style={styles.label}>
            Tipo de registro
          </Text>

          <FinanceOptions
            options={ENTITY_OPTIONS}
            value={entity}
            onChange={changeEntity}
          />

          <Text style={styles.label}>
            Operação
          </Text>

          <FinanceOptions
            options={availableActions}
            value={action}
            onChange={changeAction}
          />

          {!!entityId && (

            <Text style={styles.muted}>
              Exibindo histórico de um registro específico.
            </Text>

          )}

          <FinanceButton
            label="LIMPAR FILTROS"
            variant="outline"
            onPress={clearFilters}
          />

        </FinanceCard>

        <View style={styles.row}>

          <Text style={styles.sectionTitle}>
            Eventos registrados
          </Text>

          <FinanceButton
            label="ATUALIZAR"
            variant="outline"
            disabled={loading}
            onPress={refresh}
          />

        </View>

        {loading ? (

          <FinanceLoading />

        ) : error ? (

          <FinanceError
            message={error}
            onRetry={refresh}
          />

        ) : (

          <>

            {items.length === 0 && (

              <FinanceCard>

                <Text style={styles.center}>
                  Nenhum evento encontrado.
                </Text>

              </FinanceCard>

            )}

            {items.map(item => (

              <FinanceCard key={item.id}>

                <View style={styles.row}>

                  <Text style={[
                    styles.sectionTitle,
                    {
                      color:
                        FINANCIAL_ACTION_COLORS[
                          item.action
                        ],
                    },
                  ]}>

                    {FINANCIAL_ACTION_LABELS[
                      item.action
                    ]}

                  </Text>

                  <Text style={styles.muted}>
                    #{item.event_number}
                  </Text>

                </View>

                <Text style={styles.muted}>

                  {FINANCIAL_ENTITY_LABELS[
                    item.entity_type
                  ]}

                </Text>

                <Text style={styles.text}>

                  {item.new_data.description ??
                    'Pagamento de atendimento'}

                </Text>

                {item.new_data.amount !== undefined && (

                  <Text style={styles.statValue}>

                    {formatCurrency(
                      Number(item.new_data.amount)
                    )}

                  </Text>

                )}

                <View style={styles.divider} />

                <Text style={styles.muted}>

                  Responsável: {
                    item.changed_by_name ||
                    (
                      item.changed_by
                        ? 'Usuário identificado por ID'
                        : 'Operação sem usuário identificado'
                    )
                  }

                </Text>

                <Text style={styles.muted}>

                  Data: {
                    formatDate(
                      item.created_at,
                      timezone
                    )
                  }

                </Text>

                {!!item.new_data.reversal_reason && (

                  <Text style={styles.text}>

                    Motivo: {
                      item.new_data.reversal_reason
                    }

                  </Text>

                )}

                <FinanceButton
                  label="VER DETALHES"
                  variant="outline"
                  onPress={() => openDetails(item)}
                />

              </FinanceCard>

            ))}

            <FinancePagination
              page={page}
              hasNext={
                (page + 1) * PAGE_SIZE < total
              }
              onChange={value => {

                setLoading(true);
                setPage(value);

              }}
            />

          </>

        )}

      </FinancePage>

      <FinanceModal
        visible={selected !== null}
        title="Detalhes da operação"
        saving={false}
        onClose={() => setSelected(null)}
      >

        {selected && (

          <>

            <Text style={[
              styles.sectionTitle,
              {
                color:
                  FINANCIAL_ACTION_COLORS[
                    selected.action
                  ],
              },
            ]}>

              {FINANCIAL_ACTION_LABELS[
                selected.action
              ]}

            </Text>

            <Text style={styles.muted}>
              Evento #{selected.event_number}
            </Text>

            <Text style={styles.text}>

              Responsável: {
                selected.changed_by_name ||
                'Nome não registrado'
              }

            </Text>

            <Text style={styles.muted}>

              ID do responsável: {
                selected.changed_by ?? '—'
              }

            </Text>

            <Text style={styles.muted}>

              Data: {
                formatDate(
                  selected.created_at,
                  timezone
                )
              }

            </Text>

            <Text style={styles.muted}>
              Registro: {selected.entity_id}
            </Text>

            <View style={styles.divider} />

            <Text style={styles.sectionTitle}>

              {selected.previous_data
                ? 'Alterações realizadas'
                : 'Dados registrados'}

            </Text>

            {selected.previous_data && (

              <FinanceButton
                label={
                  onlyChanged
                    ? 'MOSTRAR TODOS OS CAMPOS'
                    : 'MOSTRAR SOMENTE ALTERAÇÕES'
                }
                variant="outline"
                onPress={() => {
                  setOnlyChanged(value => !value);
                }}
              />

            )}

            {visibleKeys.length === 0 && (

              <Text style={styles.muted}>
                Nenhuma alteração visível.
              </Text>

            )}

            {visibleKeys.map(key => (

              <FinanceCard key={key}>

                <Text style={styles.label}>
                  {FIELD_LABELS[key]}
                </Text>

                {selected.previous_data && (

                  <>

                    <Text style={styles.muted}>
                      Antes
                    </Text>

                    <Text style={styles.text}>

                      {formatField(
                        key,
                        selected.previous_data[key],
                        timezone
                      )}

                    </Text>

                  </>

                )}

                <Text style={styles.muted}>

                  {selected.previous_data
                    ? 'Depois'
                    : 'Valor registrado'}

                </Text>

                <Text style={styles.text}>

                  {formatField(
                    key,
                    selected.new_data[key],
                    timezone
                  )}

                </Text>

              </FinanceCard>

            ))}

            <FinanceButton
              label="VER HISTÓRICO DESTE REGISTRO"
              onPress={() => {
                showEntityHistory(selected);
              }}
            />

            <FinanceButton
              label="FECHAR"
              variant="outline"
              onPress={() => setSelected(null)}
            />

          </>

        )}

      </FinanceModal>

    </>
  );

}