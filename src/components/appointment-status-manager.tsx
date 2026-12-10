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
  TextInput,
  View,
} from 'react-native';

import { DateTime } from 'luxon';

import {
  getAppointmentStatusHistory,
  updateAppointmentStatus,
} from '@/services/admin-appointments-api';

import {
  APPOINTMENT_STATUS_LABELS,
  APPOINTMENT_STATUS_COLORS,
} from '@/types/appointment';

import type {
  Appointment,
  AppointmentStatus,
} from '@/types/appointment';

import type {
  AdminAppointment,
} from '@/types/admin-appointment';

import type {
  AppointmentStatusHistory,
} from '@/types/appointment-history';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

interface Props {
  appointment: AdminAppointment;

  timezone: string;

  onUpdated: (appointment: Appointment) => void;

  onSavingChange: (saving: boolean) => void;
}

interface StatusAction {
  status: AppointmentStatus;
  label: string;
  description: string;
  color: string;
}

const ACTIONS: StatusAction[] = [
  {
    status: 'in_progress',
    label: 'INICIAR ATENDIMENTO',
    description:
      'O atendimento será marcado como iniciado.',
    color: '#60A5FA',
  },
  {
    status: 'completed',
    label: 'CONCLUIR ATENDIMENTO',
    description:
      'O atendimento será encerrado como concluído.',
    color: '#4ADE80',
  },
  {
    status: 'cancelled',
    label: 'CANCELAR AGENDAMENTO',
    description:
      'A reserva será cancelada e o horário poderá ser liberado.',
    color: '#F87171',
  },
  {
    status: 'no_show',
    label: 'REGISTRAR AUSÊNCIA',
    description:
      'O atendimento será encerrado por ausência do cliente.',
    color: '#AAAAAA',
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

  return 'Não foi possível concluir a operação.';
}

export default function AppointmentStatusManager({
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
    useState<AppointmentStatus | null>(null);

  const [reason, setReason] =
    useState('');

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

  useEffect(() => {

    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(timer);

  }, []);

  useEffect(() => {

    let active = true;

    void reloadKey;

    getAppointmentStatusHistory(appointment.id)
      .then((data) => {

        if (!active) return;

        setHistory(data);
        setHistoryError('');

      })
      .catch((err) => {

        if (!active) return;

        setHistoryError(getErrorMessage(err));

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

  const startTime = DateTime.fromISO(
    appointment.starts_at,
    { setZone: true }
  ).toMillis();

  const endTime = DateTime.fromISO(
    appointment.ends_at,
    { setZone: true }
  ).toMillis();

  const canStart =
    now >= startTime - 15 * 60 * 1000;

  const canRegisterAbsence =
    now >= endTime;

  const availableActions = ACTIONS.filter(
    (action) => {

      if (appointment.status === 'confirmed') {
        return action.status !== 'completed';
      }

      if (appointment.status === 'in_progress') {
        return action.status === 'completed';
      }

      return false;

    }
  );

  const selectedAction = ACTIONS.find(
    (action) => action.status === pendingStatus
  );

  function isActionDisabled(
    status: AppointmentStatus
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

  function selectAction(
    status: AppointmentStatus
  ) {

    if (isActionDisabled(status)) return;

    setPendingStatus(status);
    setReason('');
    setError('');
    setSuccess('');

  }

  function cancelAction() {

    if (saveLock.current) return;

    setPendingStatus(null);
    setReason('');
    setError('');

  }

  function formatDateTime(value: string) {

    return DateTime.fromISO(value, {
      setZone: true,
    })
      .setZone(timezone)
      .toFormat("dd/MM/yyyy 'às' HH:mm:ss");

  }

  function reloadHistory() {

    setLoadingHistory(true);
    setHistoryError('');
    setReloadKey((value) => value + 1);

  }

  async function confirmAction() {

    if (!pendingStatus || saveLock.current) {
      return;
    }

    if (
      !availableActions.some(
        (action) => action.status === pendingStatus
      ) ||
      isActionDisabled(pendingStatus)
    ) {

      setError(
        'Esta alteração não está mais disponível.'
      );

      return;

    }

    if (
      pendingStatus === 'cancelled' &&
      !reason.trim()
    ) {

      setError(
        'Informe o motivo do cancelamento.'
      );

      return;

    }

    if (reason.trim().length > 500) {

      setError(
        'A justificativa deve possuir até 500 caracteres.'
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
        await updateAppointmentStatus({
          appointmentId: appointment.id,
          newStatus: pendingStatus,
          reason:
            pendingStatus === 'cancelled'
              ? reason.trim()
              : null,
        });

      onUpdated(updated);

      setSuccess(
        'Status atualizado com sucesso.'
      );

      setPendingStatus(null);
      setReason('');

      reloadHistory();

    } catch (err) {

      setError(
        `${getErrorMessage(err)} ` +
        'Se houver dúvida sobre a alteração, atualize a agenda antes de tentar novamente.'
      );

    } finally {

      saveLock.current = false;

      setSaving(false);
      onSavingChange(false);

    }

  }

  return (
    <View style={styles.container}>

      {/* GERENCIAMENTO */}

      <Text style={styles.title}>
        Gerenciar atendimento
      </Text>

      <View style={styles.currentStatus}>
        <Text style={styles.muted}>
          Status atual
        </Text>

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
          {APPOINTMENT_STATUS_LABELS[
            appointment.status
          ]}
        </Text>
      </View>

      {availableActions.length === 0 ? (
        <View style={styles.infoBox}>
          <Text style={styles.muted}>
            Este atendimento está encerrado.
            Nenhuma alteração está disponível.
          </Text>
        </View>
      ) : pendingStatus && selectedAction ? (
        <View style={styles.confirmationBox}>

          <Text style={styles.subtitle}>
            Confirmar alteração
          </Text>

          <Text
            style={[
              styles.statusText,
              { color: selectedAction.color },
            ]}
          >
            {APPOINTMENT_STATUS_LABELS[
              pendingStatus
            ]}
          </Text>

          <Text style={styles.muted}>
            {selectedAction.description}
          </Text>

          {pendingStatus === 'cancelled' && (
            <>
              <Text style={styles.label}>
                Motivo do cancelamento *
              </Text>

              <TextInput
                style={styles.textArea}
                value={reason}
                onChangeText={setReason}
                editable={!saving}
                multiline
                maxLength={500}
                placeholder="Informe a justificativa..."
                placeholderTextColor="#777777"
              />

              <Text style={styles.muted}>
                {reason.length}/500 caracteres
              </Text>
            </>
          )}

          <Text style={styles.muted}>
            A alteração será registrada
            permanentemente no histórico.
          </Text>

          <View style={styles.actions}>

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
              disabled={
                saving ||
                (
                  pendingStatus === 'cancelled' &&
                  !reason.trim()
                )
              }
              style={[
                styles.primaryButton,
                (
                  saving ||
                  (
                    pendingStatus === 'cancelled' &&
                    !reason.trim()
                  )
                ) && styles.disabled,
              ]}
              onPress={() => void confirmAction()}
            >
              {saving ? (
                <ActivityIndicator color={DARK} />
              ) : (
                <Text style={styles.primaryText}>
                  CONFIRMAR
                </Text>
              )}
            </Pressable>

          </View>
        </View>
      ) : (
        <View style={styles.actionList}>

          {availableActions.map((action) => {

            const disabled =
              isActionDisabled(action.status);

            return (
              <View
                key={action.status}
                style={styles.actionItem}
              >

                <Pressable
                  disabled={disabled}
                  style={[
                    styles.actionButton,
                    {
                      borderColor: action.color,
                    },
                    disabled && styles.disabled,
                  ]}
                  onPress={() =>
                    selectAction(action.status)
                  }
                >
                  <Text
                    style={[
                      styles.actionText,
                      { color: action.color },
                    ]}
                  >
                    {action.label}
                  </Text>
                </Pressable>

                {action.status === 'in_progress' &&
                  !canStart && (
                    <Text style={styles.muted}>
                      Disponível a partir de{' '}
                      {formatDateTime(
                        new Date(
                          startTime - 15 * 60 * 1000
                        ).toISOString()
                      )}
                    </Text>
                  )}

                {action.status === 'no_show' &&
                  !canRegisterAbsence && (
                    <Text style={styles.muted}>
                      Disponível após o término
                      do horário reservado.
                    </Text>
                  )}

              </View>
            );

          })}

        </View>
      )}

      {error ? (
        <Text style={styles.error}>
          {error}
        </Text>
      ) : null}

      {success ? (
        <Text style={styles.success}>
          {success}
        </Text>
      ) : null}

      {/* HISTÓRICO */}

      <View style={styles.divider} />

      <View style={styles.historyHeader}>

        <Text style={styles.title}>
          Histórico de alterações
        </Text>

        <Pressable
          disabled={loadingHistory || saving}
          onPress={reloadHistory}
        >
          <Text style={styles.secondaryText}>
            ATUALIZAR
          </Text>
        </Pressable>

      </View>

      {loadingHistory ? (
        <ActivityIndicator color={GOLD} />
      ) : historyError ? (
        <View style={styles.infoBox}>

          <Text style={styles.error}>
            {historyError}
          </Text>

          <Pressable onPress={reloadHistory}>
            <Text style={styles.secondaryText}>
              TENTAR NOVAMENTE
            </Text>
          </Pressable>

        </View>
      ) : history.length === 0 ? (
        <Text style={styles.muted}>
          Nenhum registro de alteração encontrado.
        </Text>
      ) : (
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

              <Text
                style={[
                  styles.statusText,
                  {
                    color:
                      APPOINTMENT_STATUS_COLORS[
                        item.new_status
                      ],
                  },
                ]}
              >
                {item.previous_status
                  ? (
                    APPOINTMENT_STATUS_LABELS[
                      item.previous_status
                    ] + ' → '
                  )
                  : 'Criação → '}

                {APPOINTMENT_STATUS_LABELS[
                  item.new_status
                ]}
              </Text>

              <Text style={styles.muted}>
                Responsável:{' '}
                {item.changed_by_name ||
                  'Usuário sem nome'}
              </Text>

              <Text style={styles.muted}>
                {formatDateTime(item.created_at)}
              </Text>

              {item.reason ? (
                <Text style={styles.reasonText}>
                  Motivo: {item.reason}
                </Text>
              ) : null}

            </View>
          </View>
        ))
      )}

    </View>
  );
}

const styles = StyleSheet.create({

  container: {
    gap: 16,
    paddingTop: 10,
  },

  title: {
    color: LIGHT,
    fontSize: 18,
    fontWeight: '700',
  },

  subtitle: {
    color: LIGHT,
    fontSize: 16,
    fontWeight: '700',
  },

  muted: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 19,
  },

  label: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '700',
  },

  currentStatus: {
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 6,
    padding: 14,
    gap: 7,
  },

  statusText: {
    fontSize: 13,
    fontWeight: '800',
  },

  actionList: {
    gap: 12,
  },

  actionItem: {
    gap: 6,
  },

  actionButton: {
    borderWidth: 1,
    borderRadius: 6,
    minHeight: 46,
    padding: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },

  actionText: {
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },

  confirmationBox: {
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 8,
    padding: 16,
    gap: 14,
  },

  infoBox: {
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 6,
    padding: 14,
    gap: 12,
  },

  textArea: {
    backgroundColor: '#171717',
    color: LIGHT,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 6,
    padding: 12,
    minHeight: 100,
    textAlignVertical: 'top',
    fontSize: 14,
  },

  actions: {
    flexDirection: 'row',
    gap: 10,
  },

  secondaryButton: {
    flex: 1,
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
  },

  primaryButton: {
    flex: 1,
    backgroundColor: GOLD,
    borderRadius: 6,
    padding: 14,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },

  primaryText: {
    color: DARK,
    fontSize: 11,
    fontWeight: '900',
  },

  disabled: {
    opacity: 0.35,
  },

  error: {
    color: '#F87171',
    fontSize: 13,
    lineHeight: 20,
  },

  success: {
    color: '#4ADE80',
    fontSize: 13,
    lineHeight: 20,
  },

  divider: {
    height: 1,
    backgroundColor: '#333333',
    marginVertical: 5,
  },

  historyHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },

  historyItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333333',
    paddingBottom: 14,
  },

  historyDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
  },

  historyContent: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },

  reasonText: {
    color: LIGHT,
    fontSize: 12,
    lineHeight: 19,
  },

});