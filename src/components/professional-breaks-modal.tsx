import { useEffect, useState } from 'react';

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

import {
  getProfessionalBreaks,
  createProfessionalBreak,
  updateProfessionalBreak,
  deleteProfessionalBreak,
} from '@/services/professional-breaks-api';

import {
  getProfessionalHours,
} from '@/services/professional-hours-api';

import { WEEK_DAYS } from '@/types/business-hours';

import type { Professional } from '@/types/professional';
import type { ProfessionalBreak } from '@/types/professional-break';
import type { ProfessionalHours } from '@/types/professional-hours';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';
const DANGER = '#F87171';

interface Props {
  professional: Professional;
  onClose: () => void;
}

function validTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function formatTime(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);

  if (digits.length <= 2) return digits;

  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

function toMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);

  return hours * 60 + minutes;
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  if (hours === 0) return `${remaining}min`;

  return remaining > 0
    ? `${hours}h ${remaining}min`
    : `${hours}h`;
}

function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null) {
    if ('code' in error && error.code === '23P01') {
      return 'Este intervalo se sobrepõe a outro intervalo cadastrado.';
    }

    if (
      'message' in error &&
      typeof error.message === 'string'
    ) {
      return error.message;
    }
  }

  return 'Não foi possível concluir a operação.';
}

export default function ProfessionalBreaksModal({
  professional,
  onClose,
}: Props) {
  const [breaks, setBreaks] =
    useState<ProfessionalBreak[]>([]);

  const [hours, setHours] =
    useState<ProfessionalHours[]>([]);

  const [selectedDay, setSelectedDay] = useState(1);

  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formVisible, setFormVisible] = useState(false);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [deletingId, setDeletingId] =
    useState<string | null>(null);

  const [description, setDescription] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  useEffect(() => {
    let active = true;

    Promise.all([
      getProfessionalBreaks(professional.id),
      getProfessionalHours(professional.id),
    ])
      .then(([breakData, hoursData]) => {
        if (!active) return;

        setBreaks(breakData);
        setHours(hoursData);
        setLoaded(true);
        setError('');
      })
      .catch((err) => {
        console.error(err);

        if (active) {
          setLoaded(false);
          setError(
            'Não foi possível carregar os intervalos.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [professional.id, attempt]);

  const currentHours = hours.find(
    (item) => item.day_of_week === selectedDay
  );

  const currentBreaks = breaks
    .filter(
      (item) => item.day_of_week === selectedDay
    )
    .sort((a, b) =>
      a.start_time.localeCompare(b.start_time)
    );

  const working = Boolean(
    currentHours?.is_working &&
    currentHours.start_time &&
    currentHours.end_time
  );

  const shiftStart =
    currentHours?.start_time?.slice(0, 5) ?? '';

  const shiftEnd =
    currentHours?.end_time?.slice(0, 5) ?? '';

  const grossMinutes = working
    ? toMinutes(shiftEnd) - toMinutes(shiftStart)
    : 0;

  const breakMinutes = currentBreaks.reduce(
    (total, item) =>
      total +
      toMinutes(item.end_time) -
      toMinutes(item.start_time),
    0
  );

  const availableMinutes = Math.max(
    0,
    grossMinutes - breakMinutes
  );

  const busy = loading || saving;

  function resetForm() {
    setFormVisible(false);
    setEditingId(null);
    setDescription('');
    setStartTime('');
    setEndTime('');
  }

  function selectDay(day: number) {
    if (busy) return;

    setSelectedDay(day);
    setError('');
    setSuccess('');
    setDeletingId(null);
    resetForm();
  }

  function openCreateForm() {
    if (!working || busy) return;

    setError('');
    setSuccess('');
    setDeletingId(null);
    setEditingId(null);
    setDescription('Almoço');
    setStartTime('');
    setEndTime('');
    setFormVisible(true);
  }

  function openEditForm(item: ProfessionalBreak) {
    setError('');
    setSuccess('');
    setDeletingId(null);

    setEditingId(item.id);
    setDescription(item.description);
    setStartTime(item.start_time.slice(0, 5));
    setEndTime(item.end_time.slice(0, 5));

    setFormVisible(true);
  }

  function validateForm(): string | null {
    if (!working) {
      return 'Configure a jornada deste dia primeiro.';
    }

    if (
      description.trim().length < 1 ||
      description.trim().length > 100
    ) {
      return 'Informe uma descrição válida.';
    }

    if (
      !validTime(startTime) ||
      !validTime(endTime)
    ) {
      return 'Informe horários no formato HH:MM.';
    }

    if (startTime >= endTime) {
      return 'O término deve ser posterior ao início.';
    }

    if (
      startTime < shiftStart ||
      endTime > shiftEnd
    ) {
      return 'O intervalo deve respeitar a jornada profissional.';
    }

    const overlapping = currentBreaks.some(
      (item) =>
        item.id !== editingId &&
        startTime < item.end_time.slice(0, 5) &&
        endTime > item.start_time.slice(0, 5)
    );

    if (overlapping) {
      return 'Este intervalo se sobrepõe a outro intervalo.';
    }

    return null;
  }

  const validationError = formVisible
    ? validateForm()
    : null;

  async function handleSave() {
    if (busy || !formVisible) return;

    const validation = validateForm();

    if (validation) {
      setError(validation);
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const payload = {
        description: description.trim(),
        start_time: startTime,
        end_time: endTime,
      };

      if (editingId) {
        const updated = await updateProfessionalBreak(
          editingId,
          payload
        );

        setBreaks((current) =>
          current.map((item) =>
            item.id === updated.id ? updated : item
          )
        );

        setSuccess('Intervalo atualizado com sucesso!');
      } else {
        const created = await createProfessionalBreak({
          ...payload,
          professional_id: professional.id,
          day_of_week: selectedDay,
        });

        setBreaks((current) => [
          ...current,
          created,
        ]);

        setSuccess('Intervalo cadastrado com sucesso!');
      }

      resetForm();
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (busy) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await deleteProfessionalBreak(id);

      setBreaks((current) =>
        current.filter((item) => item.id !== id)
      );

      setDeletingId(null);

      if (editingId === id) {
        resetForm();
      }

      setSuccess('Intervalo removido com sucesso!');
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function handleRetry() {
    setLoading(true);
    setLoaded(false);
    setError('');
    setAttempt((current) => current + 1);
  }

  function handleClose() {
    if (!saving) onClose();
  }

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
          >
            <View style={styles.header}>
              <View style={styles.flex}>
                <Text style={styles.eyebrow}>
                  GERENCIAMENTO DE INTERVALOS
                </Text>

                <Text style={styles.title}>
                  Intervalos e pausas
                </Text>
              </View>

              <Pressable
                disabled={saving}
                onPress={handleClose}
                accessibilityLabel="Fechar modal"
              >
                <Text style={styles.close}>×</Text>
              </Pressable>
            </View>

            <View style={styles.professionalBox}>
              <View style={styles.avatar}>
                <Text style={styles.initial}>
                  {professional.name
                    .trim()
                    .charAt(0)
                    .toUpperCase()}
                </Text>
              </View>

              <View style={styles.flex}>
                <Text style={styles.name}>
                  {professional.name}
                </Text>

                <Text style={styles.specialty}>
                  {professional.specialty}
                </Text>
              </View>
            </View>

            {loading ? (
              <View style={styles.loader}>
                <ActivityIndicator
                  size="large"
                  color={GOLD}
                />

                <Text style={styles.muted}>
                  Carregando intervalos...
                </Text>
              </View>
            ) : (
              <>
                {error ? (
                  <View style={styles.messageBox}>
                    <Text style={styles.error}>
                      {error}
                    </Text>

                    {!loaded ? (
                      <Pressable
                        style={styles.secondaryButton}
                        onPress={handleRetry}
                      >
                        <Text style={styles.secondaryText}>
                          TENTAR NOVAMENTE
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}

                {success ? (
                  <View style={styles.messageBox}>
                    <Text style={styles.success}>
                      {success}
                    </Text>
                  </View>
                ) : null}

                {loaded ? (
                  <>
                    <Text style={styles.label}>
                      Selecione o dia da semana
                    </Text>

                    <View style={styles.weekDays}>
                      {WEEK_DAYS.map((day) => {
                        const selected =
                          selectedDay === day.value;

                        const dayBreaks = breaks.filter(
                          (item) =>
                            item.day_of_week === day.value
                        ).length;

                        return (
                          <Pressable
                            key={day.value}
                            disabled={busy}
                            onPress={() =>
                              selectDay(day.value)
                            }
                            style={[
                              styles.dayButton,
                              selected &&
                                styles.selectedDayButton,
                            ]}
                          >
                            <Text
                              style={[
                                styles.dayButtonText,
                                selected &&
                                  styles.selectedDayText,
                              ]}
                            >
                              {day.label
                                .slice(0, 3)
                                .toUpperCase()}
                            </Text>

                            <Text
                              style={[
                                styles.dayCount,
                                selected &&
                                  styles.selectedDayText,
                              ]}
                            >
                              {dayBreaks}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    <View style={styles.shiftBox}>
                      <Text style={styles.eyebrow}>
                        JORNADA DE TRABALHO
                      </Text>

                      <Text style={styles.shiftTime}>
                        {working
                          ? `${shiftStart} – ${shiftEnd}`
                          : 'Sem expediente'}
                      </Text>

                      <Text style={styles.muted}>
                        {
                          WEEK_DAYS.find(
                            (day) =>
                              day.value === selectedDay
                          )?.label
                        }
                      </Text>
                    </View>

                    <View style={styles.stats}>
                      {[
                        {
                          label: 'JORNADA',
                          value: grossMinutes,
                        },
                        {
                          label: 'INTERVALOS',
                          value: breakMinutes,
                        },
                        {
                          label: 'DISPONIBILIDADE',
                          value: availableMinutes,
                        },
                      ].map((stat) => (
                        <View
                          key={stat.label}
                          style={styles.statCard}
                        >
                          <Text style={styles.statLabel}>
                            {stat.label}
                          </Text>

                          <Text style={styles.statValue}>
                            {formatDuration(stat.value)}
                          </Text>
                        </View>
                      ))}
                    </View>

                    {working && grossMinutes > 0 ? (
                      <View style={styles.timelineBox}>
                        <View style={styles.timeline}>
                          {currentBreaks.map((item) => {
                            const offset =
                              toMinutes(item.start_time) -
                              toMinutes(shiftStart);

                            const duration =
                              toMinutes(item.end_time) -
                              toMinutes(item.start_time);

                            return (
                              <View
                                key={item.id}
                                style={[
                                  styles.timelineBreak,
                                  {
                                    left: `${
                                      (offset /
                                        grossMinutes) *
                                      100
                                    }%`,

                                    width: `${
                                      (duration /
                                        grossMinutes) *
                                      100
                                    }%`,
                                  },
                                ]}
                              />
                            );
                          })}
                        </View>

                        <View style={styles.timelineLabels}>
                          <Text style={styles.muted}>
                            {shiftStart}
                          </Text>

                          <Text style={styles.muted}>
                            {shiftEnd}
                          </Text>
                        </View>

                        <View style={styles.legend}>
                          <View style={styles.legendItem}>
                            <View
                              style={[
                                styles.legendDot,
                                { backgroundColor: GOLD },
                              ]}
                            />

                            <Text style={styles.muted}>
                              Disponível
                            </Text>
                          </View>

                          <View style={styles.legendItem}>
                            <View
                              style={[
                                styles.legendDot,
                                {
                                  backgroundColor:
                                    '#D97757',
                                },
                              ]}
                            />

                            <Text style={styles.muted}>
                              Intervalo
                            </Text>
                          </View>
                        </View>
                      </View>
                    ) : null}

                    <View style={styles.sectionHeader}>
                      <Text style={styles.sectionTitle}>
                        Intervalos cadastrados
                      </Text>

                      <Text style={styles.muted}>
                        {currentBreaks.length}
                      </Text>
                    </View>

                    {currentBreaks.length === 0 ? (
                      <View style={styles.empty}>
                        <Text style={styles.muted}>
                          Nenhum intervalo cadastrado
                          neste dia.
                        </Text>
                      </View>
                    ) : (
                      currentBreaks.map((item) => (
                        <View
                          key={item.id}
                          style={styles.breakCard}
                        >
                          <Text style={styles.breakName}>
                            {item.description}
                          </Text>

                          <Text style={styles.breakTime}>
                            {item.start_time.slice(0, 5)}
                            {' – '}
                            {item.end_time.slice(0, 5)}
                          </Text>

                          <Text style={styles.muted}>
                            {formatDuration(
                              toMinutes(item.end_time) -
                                toMinutes(item.start_time)
                            )}
                          </Text>

                          {deletingId === item.id ? (
                            <View style={styles.confirmBox}>
                              <Text style={styles.error}>
                                Deseja realmente remover
                                este intervalo?
                              </Text>

                              <View style={styles.actions}>
                                <Pressable
                                  disabled={busy}
                                  style={styles.secondaryButton}
                                  onPress={() =>
                                    setDeletingId(null)
                                  }
                                >
                                  <Text
                                    style={styles.secondaryText}
                                  >
                                    CANCELAR
                                  </Text>
                                </Pressable>

                                <Pressable
                                  disabled={busy}
                                  style={styles.dangerButton}
                                  onPress={() =>
                                    void handleDelete(item.id)
                                  }
                                >
                                  <Text style={styles.dangerText}>
                                    CONFIRMAR
                                  </Text>
                                </Pressable>
                              </View>
                            </View>
                          ) : (
                            <View style={styles.actions}>
                              <Pressable
                                disabled={busy}
                                style={styles.secondaryButton}
                                onPress={() =>
                                  openEditForm(item)
                                }
                              >
                                <Text
                                  style={styles.secondaryText}
                                >
                                  EDITAR
                                </Text>
                              </Pressable>

                              <Pressable
                                disabled={busy}
                                style={styles.dangerButton}
                                onPress={() => {
                                  resetForm();
                                  setError('');
                                  setSuccess('');
                                  setDeletingId(item.id);
                                }}
                              >
                                <Text style={styles.dangerText}>
                                  REMOVER
                                </Text>
                              </Pressable>
                            </View>
                          )}
                        </View>
                      ))
                    )}

                    {formVisible ? (
                      <View style={styles.form}>
                        <Text style={styles.sectionTitle}>
                          {editingId
                            ? 'Editar intervalo'
                            : 'Novo intervalo'}
                        </Text>

                        <Text style={styles.label}>
                          Descrição
                        </Text>

                        <TextInput
                          style={styles.input}
                          value={description}
                          editable={!busy}
                          maxLength={100}
                          placeholder="Ex.: Almoço"
                          placeholderTextColor="#666666"
                          onChangeText={setDescription}
                        />

                        <View style={styles.fields}>
                          <View style={styles.field}>
                            <Text style={styles.label}>
                              Início
                            </Text>

                            <TextInput
                              style={styles.input}
                              value={startTime}
                              editable={!busy}
                              keyboardType="numeric"
                              maxLength={5}
                              placeholder="12:00"
                              placeholderTextColor="#666666"
                              onChangeText={(value) =>
                                setStartTime(
                                  formatTime(value)
                                )
                              }
                            />
                          </View>

                          <View style={styles.field}>
                            <Text style={styles.label}>
                              Término
                            </Text>

                            <TextInput
                              style={styles.input}
                              value={endTime}
                              editable={!busy}
                              keyboardType="numeric"
                              maxLength={5}
                              placeholder="13:00"
                              placeholderTextColor="#666666"
                              onChangeText={(value) =>
                                setEndTime(
                                  formatTime(value)
                                )
                              }
                            />
                          </View>
                        </View>

                        {validationError ? (
                          <Text style={styles.error}>
                            {validationError}
                          </Text>
                        ) : null}

                        <Pressable
                          disabled={
                            busy || Boolean(validationError)
                          }
                          style={[
                            styles.primaryButton,
                            (busy || validationError) &&
                              styles.disabled,
                          ]}
                          onPress={() => void handleSave()}
                        >
                          {saving ? (
                            <ActivityIndicator color={DARK} />
                          ) : (
                            <Text style={styles.primaryText}>
                              SALVAR INTERVALO
                            </Text>
                          )}
                        </Pressable>

                        <Pressable
                          disabled={busy}
                          style={styles.secondaryButton}
                          onPress={() => {
                            resetForm();
                            setError('');
                          }}
                        >
                          <Text style={styles.secondaryText}>
                            CANCELAR
                          </Text>
                        </Pressable>
                      </View>
                    ) : (
                      <Pressable
                        disabled={
                          busy ||
                          !working ||
                          deletingId !== null
                        }
                        style={[
                          styles.primaryButton,
                          (
                            busy ||
                            !working ||
                            deletingId !== null
                          ) && styles.disabled,
                        ]}
                        onPress={openCreateForm}
                      >
                        <Text style={styles.primaryText}>
                          + ADICIONAR INTERVALO
                        </Text>
                      </Pressable>
                    )}

                    {!working ? (
                      <Text style={styles.warning}>
                        Configure a jornada deste dia
                        antes de adicionar intervalos.
                      </Text>
                    ) : null}

                    <View style={styles.notice}>
                      <Text style={styles.eyebrow}>
                        IMPORTANTE
                      </Text>

                      <Text style={styles.muted}>
                        Os intervalos são recorrentes
                        semanalmente e serão descontados
                        da disponibilidade do profissional
                        nos futuros agendamentos.
                      </Text>
                    </View>
                  </>
                ) : null}
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.80)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },

  modal: {
    width: '100%',
    maxWidth: 720,
    maxHeight: '92%',
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 12,
    overflow: 'hidden',
  },

  content: {
    padding: 24,
    gap: 18,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  flex: {
    flex: 1,
    gap: 6,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
  },

  title: {
    color: LIGHT,
    fontSize: 25,
    fontWeight: '800',
  },

  close: {
    color: MUTED,
    fontSize: 32,
    paddingHorizontal: 8,
  },

  professionalBox: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },

  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#29251D',
    alignItems: 'center',
    justifyContent: 'center',
  },

  initial: {
    color: GOLD,
    fontSize: 24,
    fontWeight: '800',
  },

  name: {
    color: LIGHT,
    fontSize: 18,
    fontWeight: '700',
  },

  specialty: {
    color: GOLD,
    fontSize: 13,
  },

  label: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '600',
  },

  weekDays: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  dayButton: {
    flexGrow: 1,
    minWidth: 48,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 6,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    gap: 6,
  },

  selectedDayButton: {
    backgroundColor: GOLD,
    borderColor: GOLD,
  },

  dayButtonText: {
    color: LIGHT,
    fontSize: 11,
    fontWeight: '700',
  },

  dayCount: {
    color: MUTED,
    fontSize: 11,
  },

  selectedDayText: {
    color: DARK,
  },

  shiftBox: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 8,
    padding: 18,
    gap: 10,
  },

  shiftTime: {
    color: GOLD,
    fontSize: 24,
    fontWeight: '800',
  },

  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  statCard: {
    flexGrow: 1,
    flexBasis: 100,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 6,
    padding: 14,
    gap: 10,
  },

  statLabel: {
    color: MUTED,
    fontSize: 9,
    letterSpacing: 0.5,
  },

  statValue: {
    color: GOLD,
    fontSize: 21,
    fontWeight: '800',
  },

  timelineBox: {
    gap: 10,
  },

  timeline: {
    height: 28,
    backgroundColor: GOLD,
    borderRadius: 5,
    overflow: 'hidden',
    position: 'relative',
  },

  timelineBreak: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: '#D97757',
  },

  timelineLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
  },

  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  sectionTitle: {
    color: LIGHT,
    fontSize: 17,
    fontWeight: '700',
  },

  empty: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 6,
    padding: 22,
    alignItems: 'center',
  },

  breakCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 8,
    padding: 16,
    gap: 10,
  },

  breakName: {
    color: LIGHT,
    fontSize: 16,
    fontWeight: '700',
  },

  breakTime: {
    color: GOLD,
    fontSize: 19,
    fontWeight: '700',
  },

  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 6,
  },

  confirmBox: {
    borderWidth: 1,
    borderColor: '#633333',
    borderRadius: 6,
    padding: 12,
    gap: 10,
  },

  form: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 8,
    padding: 18,
    gap: 14,
  },

  fields: {
    flexDirection: 'row',
    gap: 12,
  },

  field: {
    flex: 1,
    minWidth: 0,
    gap: 8,
  },

  input: {
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#383838',
    borderRadius: 5,
    padding: 13,
    color: LIGHT,
    fontSize: 16,
    minHeight: 48,
  },

  primaryButton: {
    backgroundColor: GOLD,
    borderRadius: 5,
    padding: 16,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },

  primaryText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center',
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 5,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  secondaryText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    textAlign: 'center',
  },

  dangerButton: {
    borderWidth: 1,
    borderColor: '#633333',
    borderRadius: 5,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  dangerText: {
    color: DANGER,
    fontSize: 11,
    fontWeight: '700',
  },

  muted: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 20,
  },

  warning: {
    color: GOLD,
    fontSize: 12,
    lineHeight: 20,
  },

  error: {
    color: DANGER,
    fontSize: 12,
    lineHeight: 20,
  },

  success: {
    color: '#4ADE80',
    fontSize: 13,
    lineHeight: 20,
  },

  messageBox: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 6,
    padding: 14,
    gap: 12,
  },

  loader: {
    padding: 40,
    alignItems: 'center',
    gap: 15,
  },

  notice: {
    backgroundColor: '#211D16',
    borderWidth: 1,
    borderColor: '#50432C',
    borderRadius: 6,
    padding: 16,
    gap: 10,
  },

  disabled: {
    opacity: 0.4,
  },
});