import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { DateTime } from 'luxon';

import {
  COLORS,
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
  searchExpenses,
  createExpense,
  updateExpense,
  toggleExpenseStatus,
  isExpenseConflict,
} from '@/services/finance-api';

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

import type {
  Expense,
  ExpenseCategory,
  ExpenseFormData,
  PaymentMethod,
} from '@/types/finance';

const PAGE_SIZE = 20;

type StatusFilter = 'all' | 'active' | 'inactive';
type CategoryFilter = ExpenseCategory | 'all';

const CATEGORIES = (
  Object.keys(EXPENSE_CATEGORY_LABELS) as ExpenseCategory[]
).map(value => ({
  value,
  label: EXPENSE_CATEGORY_LABELS[value],
}));

const METHODS = (
  Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]
).map(value => ({
  value,
  label: PAYMENT_METHOD_LABELS[value],
}));

const STATUS_OPTIONS: {
  value: StatusFilter;
  label: string;
}[] = [
  { value: 'all', label: 'Todas' },
  { value: 'active', label: 'Ativas' },
  { value: 'inactive', label: 'Inativas' },
];

const CATEGORY_FILTERS: {
  value: CategoryFilter;
  label: string;
}[] = [
  { value: 'all', label: 'Todas as categorias' },
  ...CATEGORIES,
];

function parseAmount(value: string) {

  const clean = value.trim();

  if (!/^\d{1,10}([,.]\d{1,2})?$/.test(clean)) {
    return NaN;
  }

  return Number(clean.replace(',', '.'));

}

function maskDate(value: string) {

  const digits = value.replace(/\D/g, '').slice(0, 8);

  return digits
    .replace(/^(\d{2})(\d)/, '$1/$2')
    .replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2');

}

export default function ExpensesScreen() {

  const [items, setItems] = useState<Expense[]>([]);

  const [timezone, setTimezone] =
    useState(BUSINESS_TIMEZONE);

  const [status, setStatus] =
    useState<StatusFilter>('active');

  const [categoryFilter, setCategoryFilter] =
    useState<CategoryFilter>('all');

  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');

  const [modalOpen, setModalOpen] = useState(false);

  const [editing, setEditing] =
    useState<Expense | null>(null);

  const [statusTarget, setStatusTarget] =
    useState<Expense | null>(null);

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');

  const [category, setCategory] =
    useState<ExpenseCategory>('other');

  const [method, setMethod] =
    useState<PaymentMethod>('pix');

  const saveLock = useRef(false);

  useFocusEffect(
    useCallback(() => {

      let active = true;
      void reloadKey;

      const timer = setTimeout(async () => {

        setLoading(true);
        setError('');

        try {

          const [settings, data] = await Promise.all([

            getBookingSettings(),

            searchExpenses({
              search: appliedSearch,

              active:
                status === 'all'
                  ? undefined
                  : status === 'active',

              category:
                categoryFilter === 'all'
                  ? undefined
                  : categoryFilter,

              limit: PAGE_SIZE,
              offset: page * PAGE_SIZE,
            }),

          ]);

          if (!active) return;

          if (data.items.length === 0 && page > 0) {
            setPage(0);
            return;
          }

          setTimezone(settings.timezone);
          setItems(data.items);
          setTotal(data.total);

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
      appliedSearch,
      status,
      categoryFilter,
      page,
      reloadKey,
    ])
  );

  function refresh() {
    setLoading(true);
    setReloadKey(value => value + 1);
  }

  function formatDate(value: string) {
    return DateTime.fromISO(value)
      .setZone(timezone)
      .toFormat('dd/MM/yyyy');
  }

  function openNewExpense() {

    setEditing(null);
    setDescription('');
    setAmount('');
    setCategory('other');
    setMethod('pix');
    setNotes('');

    setDate(
      DateTime.now()
        .setZone(timezone)
        .toFormat('dd/MM/yyyy')
    );

    setFormError('');
    setSuccess('');
    setModalOpen(true);

  }

  function openEditExpense(item: Expense) {

    setEditing(item);
    setDescription(item.description);

    setAmount(
      item.amount.toFixed(2).replace('.', ',')
    );

    setCategory(item.category);
    setMethod(item.payment_method);
    setDate(formatDate(item.paid_at));
    setNotes(item.notes ?? '');

    setFormError('');
    setSuccess('');
    setModalOpen(true);

  }

  function closeModal() {

    if (saveLock.current) return;

    setModalOpen(false);
    setEditing(null);
    setFormError('');

  }

  async function saveExpense() {

    if (saveLock.current) return;

    setFormError('');

    const cleanDescription = description.trim();
    const numericAmount = parseAmount(amount);

    if (
      cleanDescription.length < 3 ||
      cleanDescription.length > 150
    ) {
      setFormError('Informe uma descrição válida.');
      return;
    }

    if (
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0 ||
      numericAmount > 9999999999.99
    ) {
      setFormError('Informe um valor válido e positivo.');
      return;
    }

    const parsedDate = DateTime.fromFormat(
      date,
      'dd/MM/yyyy',
      { zone: timezone }
    );

    if (
      !/^\d{2}\/\d{2}\/\d{4}$/.test(date) ||
      !parsedDate.isValid ||
      parsedDate.toFormat('dd/MM/yyyy') !== date
    ) {
      setFormError('Informe uma data válida.');
      return;
    }

    const today = DateTime.now()
      .setZone(timezone)
      .startOf('day');

    if (parsedDate.startOf('day').toMillis() > today.toMillis()) {
      setFormError(
        'Não registre despesas que ainda não foram pagas.'
      );
      return;
    }

    // Preserva o horário original se a data não mudou.
    const paidAt =
      editing && formatDate(editing.paid_at) === date
        ? editing.paid_at
        : parsedDate.startOf('day').toUTC().toISO();

    if (!paidAt) {
      setFormError('Data de pagamento inválida.');
      return;
    }

    const payload: ExpenseFormData = {
      description: cleanDescription,
      category,
      amount: numericAmount,
      payment_method: method,
      paid_at: paidAt,
      notes: notes.trim() || null,
    };

    saveLock.current = true;
    setSaving(true);

    try {

      if (editing) {

      await updateExpense(
        editing.id,
        payload,
        editing.version
      );

        setSuccess('Despesa atualizada com sucesso!');

      } else {

        await createExpense(payload);

        setSuccess('Despesa cadastrada com sucesso!');

      }

      setModalOpen(false);
      setEditing(null);
      setPage(0);
      refresh();

    } catch (err) {

  if (isExpenseConflict(err)) {

    setFormError(
      'Esta despesa foi alterada em outra sessão. ' +
      'Volte para a lista e confira a situação atual.'
    );

    refresh();

  } else {

    setFormError(getErrorMessage(err));

  }

} finally {

      saveLock.current = false;
      setSaving(false);

    }

  }

  async function changeExpenseStatus() {

    if (!statusTarget || saveLock.current) return;

    saveLock.current = true;
    setSaving(true);
    setFormError('');

    try {

      await toggleExpenseStatus(
        statusTarget.id,
        !statusTarget.active,
        statusTarget.version
      );

      setSuccess(
        statusTarget.active
          ? 'Despesa desativada com sucesso!'
          : 'Despesa reativada com sucesso!'
      );

      setStatusTarget(null);
      setPage(0);
      refresh();

    } catch (err) {

  if (isExpenseConflict(err)) {

    setFormError(
      'Esta despesa foi alterada em outra sessão. ' +
      'Feche esta janela e abra a despesa novamente ' +
      'para conferir os dados atualizados.'
    );

    refresh();

  } else {

    setFormError(
      getErrorMessage(err) +
      (
        editing
          ? ' Confira os dados antes de tentar novamente.'
          : ' Confira a lista antes de repetir o cadastro.'
      )
    );

  }

} finally {

      saveLock.current = false;
      setSaving(false);

    }

  }

  const activeTotal = items
    .filter(item => item.active)
    .reduce((sum, item) => sum + item.amount, 0);

  return (
    <>

      <FinancePage
        title="Despesas"
        description="Controle os gastos pagos pelo estabelecimento."
      >

        {!loading && !error && (
          <View style={styles.grid}>

            <FinanceStat
              label="Registros encontrados"
              value={total}
            />

            <FinanceStat
              label="Despesas ativas nesta página"
              value={formatCurrency(activeTotal)}
              color={COLORS.red}
            />

          </View>
        )}

        <FinanceButton
          label="+ NOVA DESPESA"
          disabled={loading || !!error}
          onPress={openNewExpense}
        />

        <FinanceCard>

          <Text style={styles.sectionTitle}>
            Filtrar despesas
          </Text>

          <TextInput
            value={search}
            onChangeText={setSearch}
            maxLength={150}
            placeholder="Descrição da despesa..."
            placeholderTextColor={COLORS.muted}
            style={styles.input}
            onSubmitEditing={() => {
              setAppliedSearch(search.trim());
              setPage(0);
              refresh();
            }}
          />

          <FinanceButton
            label="PESQUISAR"
            onPress={() => {
              setAppliedSearch(search.trim());
              setPage(0);
              refresh();
            }}
          />

          <Text style={styles.label}>Situação</Text>

          <FinanceOptions
            options={STATUS_OPTIONS}
            value={status}
            onChange={value => {
              if (value === status) return;
              setLoading(true);
              setStatus(value);
              setPage(0);
            }}
          />

          <Text style={styles.label}>Categoria</Text>

          <FinanceOptions
            options={CATEGORY_FILTERS}
            value={categoryFilter}
            onChange={value => {
              if (value === categoryFilter) return;
              setLoading(true);
              setCategoryFilter(value);
              setPage(0);
            }}
          />

          <FinanceButton
            label="LIMPAR FILTROS"
            variant="outline"
            onPress={() => {
              setSearch('');
              setAppliedSearch('');
              setStatus('active');
              setCategoryFilter('all');
              setPage(0);
              refresh();
            }}
          />

        </FinanceCard>

        {!!success && (
          <Text style={styles.success}>{success}</Text>
        )}

        <View style={styles.row}>

          <Text style={styles.sectionTitle}>
            Despesas registradas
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
                  Nenhuma despesa encontrada.
                </Text>
              </FinanceCard>
            )}

            {items.map(item => (

              <FinanceCard key={item.id}>

                <View style={styles.row}>

                  <Text style={styles.sectionTitle}>
                    {item.description}
                  </Text>

                  <Text style={
                    item.active
                      ? styles.success
                      : styles.muted
                  }>
                    {item.active ? 'ATIVA' : 'INATIVA'}
                  </Text>

                </View>

                <Text style={[
                  styles.statValue,
                  { color: COLORS.red },
                ]}>
                  {formatCurrency(item.amount)}
                </Text>

                <View style={styles.divider} />

                <Text style={styles.muted}>
                  Categoria: {
                    EXPENSE_CATEGORY_LABELS[item.category]
                  }
                </Text>

                <Text style={styles.muted}>
                  Pagamento: {
                    PAYMENT_METHOD_LABELS[item.payment_method]
                  }
                </Text>

                <Text style={styles.muted}>
                  Data: {formatDate(item.paid_at)}
                </Text>

                {!!item.notes && (
                  <Text style={styles.text}>
                    Observações: {item.notes}
                  </Text>
                )}

                <FinanceButton
                  label="EDITAR DESPESA"
                  variant="outline"
                  onPress={() => openEditExpense(item)}
                />

                <FinanceButton
                  label={
                    item.active
                      ? 'DESATIVAR DESPESA'
                      : 'REATIVAR DESPESA'
                  }
                  variant={item.active ? 'danger' : 'primary'}
                  onPress={() => {
                    setStatusTarget(item);
                    setFormError('');
                    setSuccess('');
                  }}
                />

              </FinanceCard>

            ))}

            <FinancePagination
              page={page}
              hasNext={(page + 1) * PAGE_SIZE < total}
              onChange={value => {
                setLoading(true);
                setPage(value);
              }}
            />

          </>

        )}

      </FinancePage>

      <FinanceModal
        visible={modalOpen}
        title={editing ? 'Editar despesa' : 'Nova despesa'}
        saving={saving}
        onClose={closeModal}
      >

        <Text style={styles.label}>Descrição</Text>

        <TextInput
          value={description}
          onChangeText={setDescription}
          editable={!saving}
          maxLength={150}
          placeholder="Ex.: Aluguel do estabelecimento"
          placeholderTextColor={COLORS.muted}
          style={styles.input}
        />

        <Text style={styles.label}>Valor (R$)</Text>

        <TextInput
          value={amount}
          onChangeText={setAmount}
          editable={!saving}
          keyboardType="decimal-pad"
          maxLength={13}
          placeholder="0,00"
          placeholderTextColor={COLORS.muted}
          style={styles.input}
        />

        <Text style={styles.label}>
          Data do pagamento
        </Text>

        <TextInput
          value={date}
          onChangeText={value => setDate(maskDate(value))}
          editable={!saving}
          keyboardType="numeric"
          maxLength={10}
          placeholder="DD/MM/AAAA"
          placeholderTextColor={COLORS.muted}
          style={styles.input}
        />

        <Text style={styles.label}>Categoria</Text>

        <FinanceOptions
          options={CATEGORIES}
          value={category}
          onChange={setCategory}
          disabled={saving}
        />

        <Text style={styles.label}>
          Forma de pagamento
        </Text>

        <FinanceOptions
          options={METHODS}
          value={method}
          onChange={setMethod}
          disabled={saving}
        />

        <Text style={styles.label}>
          Observações (opcional)
        </Text>

        <TextInput
          value={notes}
          onChangeText={setNotes}
          editable={!saving}
          multiline
          maxLength={500}
          placeholder="Informações adicionais..."
          placeholderTextColor={COLORS.muted}
          style={[styles.input, styles.textarea]}
        />

        {!!formError && (
          <Text style={styles.error}>{formError}</Text>
        )}

        <FinanceButton
          label={
            editing
              ? 'SALVAR ALTERAÇÕES'
              : 'CADASTRAR DESPESA'
          }
          loading={saving}
          onPress={saveExpense}
        />

        <FinanceButton
          label="CANCELAR"
          variant="outline"
          disabled={saving}
          onPress={closeModal}
        />

      </FinanceModal>

      <FinanceModal
        visible={statusTarget !== null}
        title={
          statusTarget?.active
            ? 'Desativar despesa?'
            : 'Reativar despesa?'
        }
        saving={saving}
        onClose={() => {
          if (!saveLock.current) {
            setStatusTarget(null);
            setFormError('');
          }
        }}
      >

        {statusTarget && (
          <>

            <Text style={styles.sectionTitle}>
              {statusTarget.description}
            </Text>

            <Text style={styles.text}>
              {formatCurrency(statusTarget.amount)}
            </Text>

            <Text style={styles.muted}>
              {statusTarget.active
                ? 'O registro será preservado, mas deixará de compor os totais financeiros ativos.'
                : 'A despesa voltará a compor os totais financeiros ativos.'}
            </Text>

            {!!formError && (
              <Text style={styles.error}>
                {formError}
              </Text>
            )}

            <FinanceButton
              label="CONFIRMAR"
              variant={
                statusTarget.active ? 'danger' : 'primary'
              }
              loading={saving}
              onPress={changeExpenseStatus}
            />

            <FinanceButton
              label="VOLTAR"
              variant="outline"
              disabled={saving}
              onPress={() => setStatusTarget(null)}
            />

          </>
        )}

      </FinanceModal>

    </>
  );
}