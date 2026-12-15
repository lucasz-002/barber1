import { router, useFocusEffect } from 'expo-router';

import {
  useCallback,
  useEffect,
  useRef,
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
  getClientAppointments,
  cancelClientAppointment,
} from '@/services/client-appointments-api';

import {
  APPOINTMENT_STATUS_LABELS,
  APPOINTMENT_STATUS_COLORS,
} from '@/types/appointment';

import type {
  ClientAppointment,
} from '@/types/client-appointment';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';
const RED = '#F87171';
const GREEN = '#4ADE80';

const PAGE_SIZE = 20;

interface Props {
  history?: boolean;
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

  return 'Não foi possível realizar a operação.';
}

function formatCurrency(value: number) {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export default function ClientAppointments({
  history = false,
}: Props) {

  const [appointments, setAppointments] =
    useState<ClientAppointment[]>([]);

  const [timezone, setTimezone] =
    useState(BUSINESS_TIMEZONE);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [success, setSuccess] = useState('');

  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);

  const [reloadKey, setReloadKey] = useState(0);

  const [selected, setSelected] =
    useState<ClientAppointment | null>(null);

  const [reason, setReason] = useState('');

  const [now, setNow] = useState(() => Date.now());

  const saveLock = useRef(false);

  useEffect(() => {

    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(timer);

  }, []);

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

              getClientAppointments({
                history,
                limit: PAGE_SIZE,
                offset: page * PAGE_SIZE,
              }),

            ]);

          if (!active) return;

          if (data.length === 0 && page > 0) {
            setPage(0);
            return;
          }

          setTimezone(settings.timezone);
          setAppointments(data);
          setTotal(data[0]?.total_count ?? 0);

        } catch (err) {

          if (!active) return;

          setAppointments([]);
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

    }, [history, page, reloadKey])
  );

  function refresh() {
    setLoading(true);
    setReloadKey(value => value + 1);
  }

  function formatDate(value: string) {

    return DateTime.fromISO(value)
      .setZone(timezone)
      .setLocale('pt-BR')
      .toFormat("dd/MM/yyyy");

  }

  function formatTime(value: string) {

    return DateTime.fromISO(value)
      .setZone(timezone)
      .toFormat('HH:mm');

  }

  function canCancel(item: ClientAppointment) {

    return (
      !history &&
      item.status === 'confirmed' &&
      DateTime.fromISO(item.starts_at)
        .toMillis() > now
    );

  }

  function openCancellation(item: ClientAppointment) {

    if (!canCancel(item)) return;

    setSelected(item);
    setReason('');
    setCancelError('');
    setSuccess('');

  }

  function closeCancellation() {

    if (saveLock.current) return;

    setSelected(null);
    setReason('');
    setCancelError('');

  }

  async function confirmCancellation() {

    if (!selected || saveLock.current) return;

    if (!canCancel(selected)) {

      setCancelError(
        'O prazo para cancelamento terminou.'
      );

      return;

    }

    saveLock.current = true;

    setSaving(true);
    setCancelError('');

    try {

      await cancelClientAppointment(
        selected.id,
        reason.trim() || undefined
      );

      setSelected(null);
      setReason('');

      setSuccess(
        'Agendamento cancelado com sucesso!'
      );

      setPage(0);
      refresh();

    } catch (err) {

      setCancelError(
        getErrorMessage(err) +
        ' Caso tenha dúvidas, atualize a lista antes de tentar novamente.'
      );

    } finally {

      saveLock.current = false;
      setSaving(false);

    }

  }

  const pages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  );

  return (

    <View style={styles.screen}>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >

        <View style={styles.container}>

          <View style={styles.rowBetween}>

            <Text style={styles.logo}>
              BARBER<Text style={styles.gold}>.</Text>
            </Text>

            <Pressable
              onPress={() =>
                router.replace('/cliente')
              }
            >
              <Text style={styles.link}>
                VOLTAR AO PAINEL
              </Text>
            </Pressable>

          </View>

          <View style={styles.divider} />

          <Text style={styles.eyebrow}>
            ÁREA DO CLIENTE
          </Text>

          <Text style={styles.title}>
            {history
              ? 'Histórico de atendimentos'
              : 'Meus agendamentos'}
          </Text>

          <Text style={styles.description}>
            {history
              ? 'Consulte seus atendimentos anteriores.'
              : 'Acompanhe e gerencie seus agendamentos.'}
          </Text>

          <View style={styles.tabs}>

            <Pressable
              style={[
                styles.tab,
                !history && styles.activeTab,
              ]}
              onPress={() => {
                if (history) {
                  router.replace(
                    '/cliente/agendamentos'
                  );
                }
              }}
            >

              <Text
                style={[
                  styles.tabText,
                  !history && styles.gold,
                ]}
              >
                Agendamentos
              </Text>

            </Pressable>

            <Pressable
              style={[
                styles.tab,
                history && styles.activeTab,
              ]}
              onPress={() => {
                if (!history) {
                  router.replace(
                    '/cliente/historico'
                  );
                }
              }}
            >

              <Text
                style={[
                  styles.tabText,
                  history && styles.gold,
                ]}
              >
                Histórico
              </Text>

            </Pressable>

          </View>

          {!loading && !error && (

            <View style={styles.statCard}>

              <Text style={styles.muted}>
                {history
                  ? 'Registros no histórico'
                  : 'Agendamentos ativos'}
              </Text>

              <Text style={styles.statValue}>
                {total}
              </Text>

            </View>

          )}

          <Pressable
            style={styles.button}
            onPress={() =>
              router.push('/agendamento')
            }
          >

            <Text style={styles.buttonText}>
              + NOVO AGENDAMENTO
            </Text>

          </Pressable>

          {!!success && (

            <View style={styles.successBox}>

              <Text style={styles.success}>
                {success}
              </Text>

              <Pressable
                onPress={() =>
                  router.replace('/cliente/historico')
                }
              >
                <Text style={styles.link}>
                  CONSULTAR HISTÓRICO
                </Text>
              </Pressable>

            </View>

          )}

          <View style={styles.rowBetween}>

            <Text style={styles.sectionTitle}>
              {history
                ? 'Seus atendimentos'
                : 'Seus agendamentos'}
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
                size="large"
                color={GOLD}
              />

              <Text style={styles.muted}>
                Carregando informações...
              </Text>

            </View>

          ) : error ? (

            <View style={styles.card}>

              <Text style={styles.error}>
                {error}
              </Text>

              <Pressable
                style={styles.button}
                onPress={refresh}
              >
                <Text style={styles.buttonText}>
                  TENTAR NOVAMENTE
                </Text>
              </Pressable>

            </View>

          ) : (

            <>

              {appointments.length === 0 && (

                <View style={styles.emptyBox}>

                  <Text style={styles.sectionTitle}>
                    {history
                      ? 'Nenhum atendimento no histórico'
                      : 'Nenhum agendamento ativo'}
                  </Text>

                  <Text style={styles.muted}>
                    {history
                      ? 'Seus atendimentos finalizados aparecerão aqui.'
                      : 'Escolha um serviço e reserve seu horário.'}
                  </Text>

                </View>

              )}

              {appointments.map(item => (

                <View
                  key={item.id}
                  style={styles.card}
                >

                  <View style={styles.rowBetween}>

                    <Text style={styles.serviceName}>
                      {item.service_name}
                    </Text>

                    <View
                      style={[
                        styles.statusBadge,
                        {
                          borderColor:
                            APPOINTMENT_STATUS_COLORS[
                              item.status
                            ],
                        },
                      ]}
                    >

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

                  </View>

                  <View style={styles.divider} />

                  <Text style={styles.label}>
                    PROFISSIONAL
                  </Text>

                  <Text style={styles.detail}>
                    {item.professional_name}
                  </Text>

                  <View style={styles.detailsGrid}>

                    <View style={styles.detailBox}>

                      <Text style={styles.label}>
                        DATA
                      </Text>

                      <Text style={styles.detail}>
                        {formatDate(item.starts_at)}
                      </Text>

                    </View>

                    <View style={styles.detailBox}>

                      <Text style={styles.label}>
                        HORÁRIO
                      </Text>

                      <Text style={styles.detail}>
                        {formatTime(item.starts_at)}
                        {' — '}
                        {formatTime(item.ends_at)}
                      </Text>

                    </View>

                    <View style={styles.detailBox}>

                      <Text style={styles.label}>
                        DURAÇÃO
                      </Text>

                      <Text style={styles.detail}>
                        {item.duration_minutes} min
                      </Text>

                    </View>

                  </View>

                  <View style={styles.divider} />

                  <Text style={styles.label}>
                    VALOR DO SERVIÇO
                  </Text>

                  <Text style={styles.price}>
                    {formatCurrency(item.service_price)}
                  </Text>

                  {!!item.client_notes && (

                    <View style={styles.notesBox}>

                      <Text style={styles.label}>
                        OBSERVAÇÕES
                      </Text>

                      <Text style={styles.detail}>
                        {item.client_notes}
                      </Text>

                    </View>

                  )}

                  {item.status === 'cancelled' &&
                    !!item.cancellation_reason && (

                    <View style={styles.notesBox}>

                      <Text style={styles.error}>
                        Motivo do cancelamento
                      </Text>

                      <Text style={styles.detail}>
                        {item.cancellation_reason}
                      </Text>

                    </View>

                  )}

                  {canCancel(item) && (

                    <Pressable
                      style={styles.dangerButton}
                      onPress={() =>
                        openCancellation(item)
                      }
                    >

                      <Text style={styles.dangerText}>
                        CANCELAR AGENDAMENTO
                      </Text>

                    </Pressable>

                  )}

                  {!history &&
                    item.status === 'confirmed' &&
                    !canCancel(item) && (

                    <Text style={styles.muted}>
                      O prazo para cancelamento
                      deste agendamento terminou.
                    </Text>

                  )}

                  {item.status === 'in_progress' && (

                    <Text style={styles.muted}>
                      Seu atendimento está em andamento.
                    </Text>

                  )}

                </View>

              ))}

              {total > PAGE_SIZE && (

                <View style={styles.pagination}>

                  <Pressable
                    disabled={page === 0}
                    style={[
                      styles.outlineButton,
                      page === 0 && styles.disabled,
                    ]}
                    onPress={() => {
                      setLoading(true);
                      setPage(value => value - 1);
                    }}
                  >

                    <Text style={styles.link}>
                      ANTERIOR
                    </Text>

                  </Pressable>

                  <Text style={styles.muted}>
                    {page + 1} / {pages}
                  </Text>

                  <Pressable
                    disabled={page + 1 >= pages}
                    style={[
                      styles.outlineButton,
                      page + 1 >= pages &&
                        styles.disabled,
                    ]}
                    onPress={() => {
                      setLoading(true);
                      setPage(value => value + 1);
                    }}
                  >

                    <Text style={styles.link}>
                      PRÓXIMA
                    </Text>

                  </Pressable>

                </View>

              )}

            </>

          )}

          <Text style={styles.footer}>
            BARBER — Área do cliente
          </Text>

        </View>

      </ScrollView>

      <Modal
        visible={selected !== null}
        transparent
        animationType="fade"
        onRequestClose={closeCancellation}
      >

        <View style={styles.modalOverlay}>

          <View style={styles.modalCard}>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalContent}
            >

              <Text style={styles.sectionTitle}>
                Cancelar agendamento?
              </Text>

              <Text style={styles.description}>
                Ao confirmar, seu horário poderá
                ser disponibilizado para outros clientes.
              </Text>

              {selected && (

                <View style={styles.notesBox}>

                  <Text style={styles.serviceName}>
                    {selected.service_name}
                  </Text>

                  <Text style={styles.detail}>
                    {formatDate(selected.starts_at)}
                    {' às '}
                    {formatTime(selected.starts_at)}
                  </Text>

                  <Text style={styles.muted}>
                    {selected.professional_name}
                  </Text>

                </View>

              )}

              <Text style={styles.label}>
                MOTIVO DO CANCELAMENTO (OPCIONAL)
              </Text>

              <TextInput
                value={reason}
                onChangeText={setReason}
                editable={!saving}
                multiline
                maxLength={500}
                placeholder="Informe o motivo..."
                placeholderTextColor={MUTED}
                style={styles.textarea}
              />

              <Text style={styles.muted}>
                {reason.length}/500 caracteres
              </Text>

              {!!cancelError && (

                <Text style={styles.error}>
                  {cancelError}
                </Text>

              )}

              <Pressable
                disabled={
                  saving ||
                  !selected ||
                  !canCancel(selected)
                }
                style={[
                  styles.confirmButton,
                  (
                    saving ||
                    !selected ||
                    !canCancel(selected)
                  ) && styles.disabled,
                ]}
                onPress={confirmCancellation}
              >

                {saving ? (

                  <ActivityIndicator color={DARK} />

                ) : (

                  <Text style={styles.buttonText}>
                    CONFIRMAR CANCELAMENTO
                  </Text>

                )}

              </Pressable>

              <Pressable
                disabled={saving}
                style={[
                  styles.outlineButton,
                  saving && styles.disabled,
                ]}
                onPress={closeCancellation}
              >

                <Text style={styles.link}>
                  MANTER AGENDAMENTO
                </Text>

              </Pressable>

            </ScrollView>

          </View>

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

  content: {
    padding: 20,
    flexGrow: 1,
  },

  container: {
    width: '100%',
    maxWidth: 950,
    alignSelf: 'center',
    gap: 18,
  },

  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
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
    textAlign: 'center',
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
    fontSize: 30,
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
    lineHeight: 20,
  },

  tabs: {
    flexDirection: 'row',
    backgroundColor: CARD,
    borderRadius: 8,
    padding: 5,
    gap: 5,
  },

  tab: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },

  activeTab: {
    borderColor: GOLD,
    backgroundColor: '#29251D',
  },

  tabText: {
    color: MUTED,
    fontSize: 13,
    fontWeight: '700',
  },

  statCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 10,
    padding: 20,
    gap: 8,
  },

  statValue: {
    color: GOLD,
    fontSize: 32,
    fontWeight: '900',
  },

  button: {
    backgroundColor: GOLD,
    padding: 15,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
  },

  buttonText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
  },

  sectionTitle: {
    color: LIGHT,
    fontSize: 18,
    fontWeight: '800',
    flexShrink: 1,
  },

  card: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 12,
    padding: 18,
    gap: 14,
  },

  serviceName: {
    color: LIGHT,
    fontSize: 18,
    fontWeight: '800',
    flexShrink: 1,
  },

  statusBadge: {
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },

  label: {
    color: MUTED,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },

  detail: {
    color: LIGHT,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '600',
  },

  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },

  detailBox: {
    flex: 1,
    minWidth: 120,
    backgroundColor: DARK,
    padding: 12,
    borderRadius: 6,
    gap: 6,
  },

  price: {
    color: GOLD,
    fontSize: 26,
    fontWeight: '900',
  },

  notesBox: {
    backgroundColor: DARK,
    borderRadius: 6,
    padding: 14,
    gap: 8,
  },

  dangerButton: {
    borderWidth: 1,
    borderColor: RED,
    borderRadius: 6,
    padding: 14,
    alignItems: 'center',
  },

  dangerText: {
    color: RED,
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },

  confirmButton: {
    backgroundColor: RED,
    borderRadius: 6,
    padding: 15,
    alignItems: 'center',
  },

  outlineButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
    padding: 14,
    alignItems: 'center',
  },

  disabled: {
    opacity: 0.4,
  },

  error: {
    color: RED,
    fontSize: 13,
    lineHeight: 20,
  },

  success: {
    color: GREEN,
    fontSize: 13,
    lineHeight: 20,
  },

  successBox: {
    backgroundColor: '#14251B',
    borderWidth: 1,
    borderColor: GREEN,
    borderRadius: 8,
    padding: 16,
    gap: 12,
  },

  emptyBox: {
    backgroundColor: CARD,
    borderRadius: 10,
    padding: 28,
    alignItems: 'center',
    gap: 12,
  },

  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },

  modalCard: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '90%',
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 12,
    overflow: 'hidden',
  },

  modalContent: {
    padding: 20,
    gap: 16,
  },

  textarea: {
    backgroundColor: DARK,
    color: LIGHT,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    minHeight: 100,
    padding: 12,
    fontSize: 14,
    textAlignVertical: 'top',
  },

  footer: {
    color: MUTED,
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 20,
  },

});