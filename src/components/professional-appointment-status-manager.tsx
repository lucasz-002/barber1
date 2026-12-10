import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { DateTime } from 'luxon';

import {
  getProfessionalAppointmentHistory,
  updateProfessionalAppointmentStatus,
  type ProfessionalStatusAction,
} from '@/services/professional-appointments-api';

import {
  APPOINTMENT_STATUS_COLORS,
  APPOINTMENT_STATUS_LABELS,
  type Appointment,
} from '@/types/appointment';

import type {
  AppointmentStatusHistory,
} from '@/types/appointment-history';

import type {
  ProfessionalAppointment,
} from '@/types/professional-appointment';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

interface Props {

  appointment: ProfessionalAppointment;

  timezone: string;

  onUpdated: (appointment: Appointment) => void;

  onSavingChange: (saving: boolean) => void;

}

const ACTIONS: {
  status: ProfessionalStatusAction;
  label: string;
  description: string;
  color: string;
}[] = [

  {
    status: 'in_progress',
    label: 'INICIAR ATENDIMENTO',
    description:
      'Indica que o procedimento foi iniciado.',
    color: '#60A5FA',
  },

  {
    status: 'completed',
    label: 'CONCLUIR ATENDIMENTO',
    description:
      'Finaliza o procedimento realizado.',
    color: '#4ADE80',
  },

  {
    status: 'no_show',
    label: 'REGISTRAR NÃO COMPARECIMENTO',
    description:
      'Indica que o cliente não compareceu.',
    color: MUTED,
  },

];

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

export default function ProfessionalAppointmentStatusManager({
  appointment,
  timezone,
  onUpdated,
  onSavingChange,
}: Props) {

  const [history, setHistory] =
    useState<AppointmentStatusHistory[]>([]);

  const [loadingHistory, setLoadingHistory] =
    useState(true);

  const [historyError, setHistoryError] =
    useState('');

  const [pendingStatus, setPendingStatus] =
    useState<ProfessionalStatusAction | null>(null);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState('');

  const [success, setSuccess] =
    useState('');

  const [reloadKey, setReloadKey] =
    useState(0);

  const [now, setNow] =
    useState(() => Date.now());

  const saveLock = useRef(false);

  // ATUALIZAR RELÓGIO

  useEffect(() => {

    const timer = setInterval(() => {

      setNow(Date.now());

    }, 1000);

    return () => clearInterval(timer);

  }, []);

  // CARREGAR HISTÓRICO

  useEffect(() => {

    let active = true;

    void reloadKey;

    getProfessionalAppointmentHistory(
      appointment.id
    )

      .then((data) => {

        if (!active) return;

        setHistory(data);
        setHistoryError('');

      })

      .catch((err) => {

        if (!active) return;

        setHistoryError(
          getErrorMessage(err)
        );

      })

      .finally(() => {

        if (active) {
          setLoadingHistory(false);
        }

      });

    return () => {
      active = false;
    };

  }, [appointment.id, reloadKey]);

  // VALIDAR HORÁRIOS

  const startsAt =
    Date.parse(appointment.starts_at);

  const endsAt =
    Date.parse(appointment.ends_at);

  const canStart =
    now >= startsAt - 15 * 60 * 1000;

  const canRegisterAbsence =
    now >= endsAt;

  // IDENTIFICAR AÇÕES DISPONÍVEIS

  const availableActions = ACTIONS.filter(
    (action) => {

      if (appointment.status === 'confirmed') {

        return (
          action.status === 'in_progress' ||
          action.status === 'no_show'
        );

      }

      if (appointment.status === 'in_progress') {

        return action.status === 'completed';

      }

      return false;

    }
  );

  function isActionDisabled(
    status: ProfessionalStatusAction
  ) {

    if (saving) return true;

    if (status === 'in_progress') {
      return !canStart;
    }

    if (status === 'no_show') {
      return !canRegisterAbsence;
    }

    return false;

  }

  function formatDateTime(value: string) {

    return DateTime.fromISO(value, {
      setZone: true,
    })

      .setZone(timezone)

      .setLocale('pt-BR')

      .toFormat("dd/MM/yyyy 'às' HH:mm:ss");

  }

  function reloadHistory() {

    setLoadingHistory(true);
    setHistoryError('');

    setReloadKey(
      (value) => value + 1
    );

  }

  function selectAction(
    status: ProfessionalStatusAction
  ) {

    if (
      saveLock.current ||
      isActionDisabled(status)
    ) {
      return;
    }

    setPendingStatus(status);
    setError('');
    setSuccess('');

  }

  function cancelAction() {

    if (saveLock.current) return;

    setPendingStatus(null);
    setError('');

  }

  // CONFIRMAR ALTERAÇÃO

  async function confirmAction() {

    if (
      !pendingStatus ||
      saveLock.current
    ) {
      return;
    }

    const actionIsAvailable =
      availableActions.some(
        (action) =>
          action.status === pendingStatus
      );

    if (
      !actionIsAvailable ||
      isActionDisabled(pendingStatus)
    ) {

      setError(
        'Esta alteração não está disponível.'
      );

      return;

    }

    saveLock.current = true;

    setSaving(true);
    onSavingChange(true);

    setError('');
    setSuccess('');

    try {

      const updated =
        await updateProfessionalAppointmentStatus(
          appointment.id,
          pendingStatus
        );

      onUpdated(updated);

      setPendingStatus(null);

      setSuccess(
        'Atendimento atualizado com sucesso!'
      );

      reloadHistory();

    } catch (err) {

      setError(
        getErrorMessage(err) +
        ' Atualize a agenda antes de tentar novamente.'
      );

    } finally {

      saveLock.current = false;

      setSaving(false);
      onSavingChange(false);

    }

  }

  return (

    <View style={styles.container}>

      <View style={styles.divider} />

      {/* GERENCIAMENTO */}

      <Text style={styles.title}>
        Gerenciar atendimento
      </Text>

      <View style={styles.currentStatusBox}>

        <Text style={styles.muted}>
          Status atual
        </Text>

        <Text
          style={[
            styles.currentStatus,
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

      </View>

      {availableActions.length === 0 && (

        <View style={styles.infoBox}>

          <Text style={styles.description}>
            Este atendimento possui um status
            final e não pode mais ser alterado.
          </Text>

        </View>

      )}

      {/* AÇÕES DISPONÍVEIS */}

      {!pendingStatus &&

        availableActions.map((action) => {

          const disabled =
            isActionDisabled(action.status);

          return (

            <View
              key={action.status}
              style={styles.actionCard}
            >

              <Text style={styles.description}>
                {action.description}
              </Text>

              <Pressable
                accessibilityRole="button"
                disabled={disabled}
                style={[
                  styles.actionButton,
                  {
                    backgroundColor:
                      action.color,
                  },
                  disabled && styles.disabled,
                ]}
                onPress={() =>
                  selectAction(action.status)
                }
              >

                <Text style={styles.actionText}>
                  {action.label}
                </Text>

              </Pressable>

              {action.status === 'in_progress' &&
                !canStart && (

                  <Text style={styles.warning}>
                    Disponível a partir de{' '}
                    {formatDateTime(
                      new Date(
                        startsAt - 15 * 60 * 1000
                      ).toISOString()
                    )}.
                  </Text>

                )}

              {action.status === 'no_show' &&
                !canRegisterAbsence && (

                  <Text style={styles.warning}>
                    Disponível após{' '}
                    {formatDateTime(
                      appointment.ends_at
                    )}.
                  </Text>

                )}

            </View>

          );

        })}

      {/* CONFIRMAÇÃO */}

      {pendingStatus && (

        <View style={styles.confirmationBox}>

          <Text style={styles.confirmationTitle}>
            Confirmar alteração
          </Text>

          <Text style={styles.description}>
            Deseja alterar o status deste
            atendimento para:
          </Text>

          <Text
            style={[
              styles.currentStatus,
              {
                color:
                  APPOINTMENT_STATUS_COLORS[
                    pendingStatus
                  ],
              },
            ]}
          >
            {
              APPOINTMENT_STATUS_LABELS[
                pendingStatus
              ]
            }
          </Text>

          <Text style={styles.muted}>
            A alteração será registrada no
            histórico do atendimento.
          </Text>

          <View style={styles.buttonRow}>

            <Pressable
              disabled={saving}
              style={[
                styles.secondaryButton,
                saving && styles.disabled,
              ]}
              onPress={cancelAction}
            >

              <Text style={styles.secondaryText}>
                VOLTAR
              </Text>

            </Pressable>

            <Pressable
              disabled={saving}
              style={[
                styles.primaryButton,
                saving && styles.disabled,
              ]}
              onPress={confirmAction}
            >

              {saving ? (

                <ActivityIndicator color={DARK} />

              ) : (

                <Text style={styles.actionText}>
                  CONFIRMAR
                </Text>

              )}

            </Pressable>

          </View>

        </View>

      )}

      {/* MENSAGENS */}

      {error ? (

        <View style={styles.errorBox}>

          <Text style={styles.errorText}>
            {error}
          </Text>

        </View>

      ) : null}

      {success ? (

        <View style={styles.successBox}>

          <Text style={styles.successText}>
            {success}
          </Text>

        </View>

      ) : null}

      {/* HISTÓRICO */}

      <View style={styles.divider} />

      <View style={styles.historyHeader}>

        <Text style={styles.title}>
          Histórico do atendimento
        </Text>

        <Pressable
          disabled={loadingHistory || saving}
          onPress={reloadHistory}
        >

          <Text style={styles.link}>
            ATUALIZAR
          </Text>

        </Pressable>

      </View>

      {loadingHistory && (

        <View style={styles.loadingBox}>

          <ActivityIndicator color={GOLD} />

          <Text style={styles.muted}>
            Carregando histórico...
          </Text>

        </View>

      )}

      {!loadingHistory && historyError ? (

        <View style={styles.errorBox}>

          <Text style={styles.errorText}>
            {historyError}
          </Text>

          <Pressable onPress={reloadHistory}>

            <Text style={styles.link}>
              TENTAR NOVAMENTE
            </Text>

          </Pressable>

        </View>

      ) : null}

      {!loadingHistory &&
        !historyError &&
        history.length === 0 && (

          <Text style={styles.muted}>
            Nenhuma alteração registrada.
          </Text>

        )}

      {!loadingHistory &&
        !historyError &&

        history.map((item) => (

          <View
            key={item.id}
            style={styles.historyCard}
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
                  styles.historyStatus,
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
                {item.changed_by_name ||
                  'Não informado'}
              </Text>

              <Text style={styles.muted}>
                {formatDateTime(item.created_at)}
              </Text>

              {item.reason && (

                <Text style={styles.description}>
                  Motivo: {item.reason}
                </Text>

              )}

            </View>

          </View>

        ))}

    </View>

  );

}

const styles = StyleSheet.create({

  container: {
    gap: 16,
  },

  divider: {
    height: 1,
    backgroundColor: '#333333',
    marginVertical: 6,
  },

  title: {
    color: LIGHT,
    fontSize: 18,
    fontWeight: '800',
  },

  muted: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 18,
  },

  description: {
    color: LIGHT,
    fontSize: 13,
    lineHeight: 20,
  },

  currentStatusBox: {
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 8,
    padding: 16,
    gap: 8,
  },

  currentStatus: {
    fontSize: 18,
    fontWeight: '900',
  },

  infoBox: {
    backgroundColor: '#202020',
    borderRadius: 8,
    padding: 14,
  },

  actionCard: {
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 8,
    padding: 14,
    gap: 12,
  },

  actionButton: {
    minHeight: 48,
    padding: 14,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },

  actionText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
  },

  disabled: {
    opacity: 0.4,
  },

  warning: {
    color: GOLD,
    fontSize: 12,
    lineHeight: 18,
  },

  confirmationBox: {
    backgroundColor: '#252117',
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 8,
    padding: 16,
    gap: 12,
  },

  confirmationTitle: {
    color: GOLD,
    fontSize: 16,
    fontWeight: '800',
  },

  buttonRow: {
    flexDirection: 'row',
    gap: 10,
  },

  primaryButton: {
    flex: 1,
    minHeight: 46,
    backgroundColor: GOLD,
    borderRadius: 6,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  secondaryButton: {
    flex: 1,
    minHeight: 46,
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 6,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  secondaryText: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '800',
  },

  errorBox: {
    backgroundColor: '#241616',
    borderWidth: 1,
    borderColor: '#783838',
    borderRadius: 8,
    padding: 14,
    gap: 12,
  },

  errorText: {
    color: '#F87171',
    fontSize: 13,
    lineHeight: 20,
  },

  successBox: {
    backgroundColor: '#14251A',
    borderWidth: 1,
    borderColor: '#27633B',
    borderRadius: 8,
    padding: 14,
  },

  successText: {
    color: '#4ADE80',
    fontSize: 13,
    fontWeight: '700',
  },

  historyHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },

  link: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
  },

  loadingBox: {
    alignItems: 'center',
    padding: 20,
    gap: 12,
  },

  historyCard: {
    flexDirection: 'row',
    backgroundColor: CARD,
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

  historyStatus: {
    fontSize: 14,
    fontWeight: '800',
  },

});