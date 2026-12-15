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
  getAdminServicePayments,
  registerServicePayment,
  reverseServicePayment,
} from '@/services/finance-api';

import {
  getBookingSettings,
} from '@/services/availability-api';

import {
  BUSINESS_TIMEZONE,
} from '@/constants/business';

import {
  PAYMENT_METHOD_LABELS,
} from '@/types/finance';

import type {
  AdminServicePayment,
  PaymentMethod,
  PaymentStatus,
} from '@/types/finance';

const PAGE_SIZE = 20;

type Filter = PaymentStatus | 'all';

const FILTERS: {
  value: Filter;
  label: string;
}[] = [
  { value: 'all', label: 'Todos' },
  { value: 'paid', label: 'Pagos' },
  { value: 'pending', label: 'Pendentes' },
];

const METHODS = (
  Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]
).map(value => ({
  value,
  label: PAYMENT_METHOD_LABELS[value],
}));

export default function PaymentsScreen() {

  const [items, setItems] =
    useState<AdminServicePayment[]>([]);

  const [timezone, setTimezone] =
    useState(BUSINESS_TIMEZONE);

  const [filter, setFilter] =
    useState<Filter>('all');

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

  const [selected, setSelected] =
    useState<AdminServicePayment | null>(null);

  const [method, setMethod] =
    useState<PaymentMethod>('pix');

  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');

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

            getAdminServicePayments({
              limit: PAGE_SIZE,
              offset: page * PAGE_SIZE,
              status: filter,
              search: appliedSearch,
            }),
          ]);

          if (!active) return;

          if (data.length === 0 && page > 0) {
            setPage(0);
            return;
          }

          setTimezone(settings.timezone);
          setItems(data);
          setTotal(data[0]?.total_count ?? 0);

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

    }, [filter, appliedSearch, page, reloadKey])
  );

  function refresh() {
    setLoading(true);
    setReloadKey(value => value + 1);
  }

  function formatDate(value: string) {
    return DateTime.fromISO(value)
      .setZone(timezone)
      .toFormat("dd/MM/yyyy 'às' HH:mm");
  }

  function openPayment(item: AdminServicePayment) {
    setSelected(item);
    setMethod('pix');
    setNotes('');
    setReason('');
    setFormError('');
    setSuccess('');
  }

  function closePayment() {
    if (saveLock.current) return;

    setSelected(null);
    setFormError('');
  }

  async function savePayment() {

    if (!selected || saveLock.current) return;

    const reversing = selected.payment_status === 'paid';

    if (
      reversing &&
      (!selected.payment_id || reason.trim().length < 3)
    ) {
      setFormError(
        'Informe um motivo de estorno válido.'
      );
      return;
    }

    saveLock.current = true;

    setSaving(true);
    setFormError('');

    try {

      if (reversing && selected.payment_id) {

        await reverseServicePayment(
          selected.payment_id,
          reason.trim()
        );

        setSuccess(
          'Estorno registrado com sucesso!'
        );

      } else {

        await registerServicePayment({
          appointmentId: selected.appointment_id,
          paymentMethod: method,
          notes: notes.trim() || undefined,
        });

        setSuccess(
          'Pagamento registrado com sucesso!'
        );

      }

      setSelected(null);
      setPage(0);
      refresh();

    } catch (err) {

      setFormError(
        getErrorMessage(err) +
        ' Atualize a lista para conferir o registro antes de repetir a operação.'
      );

    } finally {

      saveLock.current = false;
      setSaving(false);

    }

  }

  const paidOnPage = items
    .filter(item => item.payment_status === 'paid')
    .reduce((sum, item) => sum + (item.amount ?? 0), 0);

  const pendingOnPage = items
    .filter(item => item.payment_status === 'pending')
    .reduce((sum, item) => sum + item.service_price, 0);

  const reversing = selected?.payment_status === 'paid';

  return (
    <>

      <FinancePage
        title="Pagamentos"
        description="Gerencie os recebimentos dos serviços realizados."
      >

        {!loading && !error && (
          <View style={styles.grid}>

            <FinanceStat
              label="Registros encontrados"
              value={total}
            />

            <FinanceStat
              label="Recebidos nesta página"
              value={formatCurrency(paidOnPage)}
              color={COLORS.green}
            />

            <FinanceStat
              label="Pendentes nesta página"
              value={formatCurrency(pendingOnPage)}
            />

          </View>
        )}

        <FinanceCard>

          <Text style={styles.sectionTitle}>
            Pesquisar pagamentos
          </Text>

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Cliente, serviço ou profissional..."
            placeholderTextColor={COLORS.muted}
            maxLength={150}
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

          <FinanceOptions
            options={FILTERS}
            value={filter}
            onChange={value => {
              if (value === filter) return;
              setLoading(true);
              setFilter(value);
              setPage(0);
            }}
          />

          <FinanceButton
            label="LIMPAR FILTROS"
            variant="outline"
            onPress={() => {
              setSearch('');
              setAppliedSearch('');
              setFilter('all');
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
            Atendimentos concluídos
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
                  Nenhum atendimento encontrado.
                </Text>
              </FinanceCard>
            )}

            {items.map(item => {

              const paid = item.payment_status === 'paid';

              return (
                <FinanceCard key={item.appointment_id}>

                  <View style={styles.row}>

                    <Text style={styles.sectionTitle}>
                      {item.service_name}
                    </Text>

                    <Text style={
                      paid ? styles.success : styles.gold
                    }>
                      {paid ? 'PAGO' : 'PENDENTE'}
                    </Text>

                  </View>

                  <View style={styles.divider} />

                  <Text style={styles.label}>CLIENTE</Text>
                  <Text style={styles.text}>
                    {item.customer_name}
                  </Text>

                  <Text style={styles.label}>PROFISSIONAL</Text>
                  <Text style={styles.text}>
                    {item.professional_name}
                  </Text>

                  <Text style={styles.muted}>
                    Atendimento: {formatDate(item.starts_at)}
                  </Text>

                  <Text style={[
                    styles.statValue,
                    { color: COLORS.gold },
                  ]}>
                    {formatCurrency(
                      item.amount ?? item.service_price
                    )}
                  </Text>

                  {paid && item.payment_method && (
                    <>

                      <Text style={styles.text}>
                        Forma: {
                          PAYMENT_METHOD_LABELS[
                            item.payment_method
                          ]
                        }
                      </Text>

                      {!!item.paid_at && (
                        <Text style={styles.muted}>
                          Recebido em: {
                            formatDate(item.paid_at)
                          }
                        </Text>
                      )}

                    </>
                  )}

                  <FinanceButton
                    label={
                      paid
                        ? 'ESTORNAR PAGAMENTO'
                        : 'REGISTRAR PAGAMENTO'
                    }
                    variant={paid ? 'danger' : 'primary'}
                    onPress={() => openPayment(item)}
                  />

                </FinanceCard>
              );
            })}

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
        visible={selected !== null}
        title={
          reversing
            ? 'Estornar pagamento'
            : 'Registrar pagamento'
        }
        saving={saving}
        onClose={closePayment}
      >

        {selected && (
          <>

            <Text style={styles.sectionTitle}>
              {selected.service_name}
            </Text>

            <Text style={styles.muted}>
              {selected.customer_name}
            </Text>

            <Text style={[
              styles.statValue,
              { color: COLORS.gold },
            ]}>
              {formatCurrency(
                selected.amount ?? selected.service_price
              )}
            </Text>

            {reversing ? (

              <>

                <Text style={styles.error}>
                  O estorno tornará o atendimento pendente
                  novamente. O registro original será preservado.
                </Text>

                <Text style={styles.muted}>
                  Esta operação não devolve dinheiro
                  automaticamente ao cliente.
                </Text>

                <Text style={styles.label}>
                  Motivo do estorno
                </Text>

                <TextInput
                  value={reason}
                  onChangeText={setReason}
                  editable={!saving}
                  maxLength={500}
                  multiline
                  placeholder="Informe o motivo..."
                  placeholderTextColor={COLORS.muted}
                  style={[styles.input, styles.textarea]}
                />

              </>

            ) : (

              <>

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
                  maxLength={500}
                  multiline
                  placeholder="Observações..."
                  placeholderTextColor={COLORS.muted}
                  style={[styles.input, styles.textarea]}
                />

                <Text style={styles.muted}>
                  Confirme somente após receber o pagamento.
                </Text>

              </>

            )}

            {!!formError && (
              <Text style={styles.error}>
                {formError}
              </Text>
            )}

            <FinanceButton
              label={
                reversing
                  ? 'CONFIRMAR ESTORNO'
                  : 'CONFIRMAR RECEBIMENTO'
              }
              variant={reversing ? 'danger' : 'primary'}
              loading={saving}
              disabled={
                reversing && reason.trim().length < 3
              }
              onPress={savePayment}
            />

            <FinanceButton
              label="VOLTAR"
              variant="outline"
              disabled={saving}
              onPress={closePayment}
            />

          </>
        )}

      </FinanceModal>

    </>
  );
}