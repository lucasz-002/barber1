
import { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  getProfessionalHours,
  updateProfessionalHours,
} from '@/services/professional-hours-api';

import {
  getBusinessHours,
} from '@/services/business-hours-api';

import {
  WEEK_DAYS,
  type BusinessHours,
} from '@/types/business-hours';

import type {
  ProfessionalHoursFormData,
} from '@/types/professional-hours';

import type {
  Professional,
} from '@/types/professional';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

interface Props {
  professional: Professional;
  onClose: () => void;
  onSaved: () => void;
}

function validTime(value: string | null): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(
    value ?? ''
  );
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

function validateDay(
  day: ProfessionalHoursFormData,
  business?: BusinessHours
): string | null {
  if (!day.is_working) return null;

  if (!business?.is_open) {
    return 'O estabelecimento está fechado neste dia.';
  }

  if (
    !validTime(day.start_time) ||
    !validTime(day.end_time)
  ) {
    return 'Informe horários válidos no formato HH:MM.';
  }

  if (day.start_time! >= day.end_time!) {
    return 'A saída deve ser posterior à entrada.';
  }

  if (
    !business.opening_time ||
    !business.closing_time
  ) {
    return 'Horário do estabelecimento não configurado.';
  }

  if (
    day.start_time! < business.opening_time.slice(0, 5) ||
    day.end_time! > business.closing_time.slice(0, 5)
  ) {
    return 'A jornada deve respeitar o horário do estabelecimento.';
  }

  return null;
}

export default function ProfessionalHoursModal({
  professional,
  onClose,
  onSaved,
}: Props) {

  const [hours, setHours] =
    useState<ProfessionalHoursFormData[]>([]);

  const [originalHours, setOriginalHours] =
    useState<ProfessionalHoursFormData[]>([]);

  const [businessHours, setBusinessHours] =
    useState<BusinessHours[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    Promise.all([
      getProfessionalHours(professional.id),
      getBusinessHours(),
    ])
      .then(([professionalData, businessData]) => {
        if (!active) return;

        if (businessData.length !== 7) {
          throw new Error(
            'Horários do estabelecimento incompletos.'
          );
        }

        const week = WEEK_DAYS.map(({ value }) => {
          const day = professionalData.find(
            (item) => item.day_of_week === value
          );

          return {
            day_of_week: value,
            is_working: day?.is_working ?? false,
            start_time:
              day?.start_time?.slice(0, 5) ?? null,
            end_time:
              day?.end_time?.slice(0, 5) ?? null,
          };
        });

        setBusinessHours(businessData);
        setHours(week);
        setOriginalHours(week);
        setError('');
      })
      .catch((err) => {
        console.error(err);

        if (active) {
          setError(
            'Não foi possível carregar os horários.'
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

  function getBusinessDay(dayOfWeek: number) {
    return businessHours.find(
      (day) => day.day_of_week === dayOfWeek
    );
  }

  function updateDay(
    dayOfWeek: number,
    changes: Partial<ProfessionalHoursFormData>
  ) {
    setError('');

    setHours((current) =>
      current.map((day) =>
        day.day_of_week === dayOfWeek
          ? { ...day, ...changes }
          : day
      )
    );
  }

  function toggleDay(
    day: ProfessionalHoursFormData,
    working: boolean
  ) {
    const business = getBusinessDay(day.day_of_week);

    if (working && !business?.is_open) return;

    updateDay(day.day_of_week, {
      is_working: working,

      start_time: working
        ? business?.opening_time?.slice(0, 5) ?? null
        : null,

      end_time: working
        ? business?.closing_time?.slice(0, 5) ?? null
        : null,
    });
  }

  function copyBusinessHours() {
    setError('');

    setHours(
      WEEK_DAYS.map(({ value }) => {
        const business = getBusinessDay(value);

        return {
          day_of_week: value,
          is_working: business?.is_open ?? false,

          start_time: business?.is_open
            ? business.opening_time?.slice(0, 5) ?? null
            : null,

          end_time: business?.is_open
            ? business.closing_time?.slice(0, 5) ?? null
            : null,
        };
      })
    );
  }

  const hasChanges =
    JSON.stringify(hours) !==
    JSON.stringify(originalHours);

  const hasInvalidHours = hours.some(
    (day) =>
      validateDay(
        day,
        getBusinessDay(day.day_of_week)
      ) !== null
  );

  const workingDays = hours.filter(
    (day) => day.is_working
  ).length;

  const totalMinutes = hours.reduce((total, day) => {
    if (
      !day.is_working ||
      validateDay(
        day,
        getBusinessDay(day.day_of_week)
      )
    ) {
      return total;
    }

    return (
      total +
      toMinutes(day.end_time!) -
      toMinutes(day.start_time!)
    );
  }, 0);

  const busy = loading || saving;

  const canSave =
    !busy &&
    hasChanges &&
    !hasInvalidHours &&
    hours.length === 7;

  function handleRestore() {
    setHours(
      originalHours.map((day) => ({ ...day }))
    );

    setError('');
  }

  async function handleSave() {
    if (!canSave) return;

    setSaving(true);
    setError('');

    try {
      await updateProfessionalHours(
        professional.id,
        hours
      );

      onSaved();
    } catch (err) {
      console.error(err);

      const message =
        typeof err === 'object' &&
        err !== null &&
        'message' in err &&
        typeof err.message === 'string'
          ? err.message
          : 'Não foi possível salvar a jornada.';

      setError(message);
    } finally {
      setSaving(false);
    }
  }

  function handleClose() {
    if (!saving) onClose();
  }

  function handleRetry() {
    setLoading(true);
    setError('');
    setAttempt((current) => current + 1);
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
              <View style={styles.headerInfo}>
                <Text style={styles.eyebrow}>
                  JORNADA INDIVIDUAL
                </Text>

                <Text style={styles.title}>
                  Horários de trabalho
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

              <View style={styles.headerInfo}>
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
                  Carregando horários...
                </Text>
              </View>
            ) : (
              <>
                {error ? (
                  <View style={styles.messageBox}>
                    <Text style={styles.error}>
                      {error}
                    </Text>

                    {hours.length !== 7 ? (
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

                {hours.length === 7 ? (
                  <>
                    <View style={styles.stats}>
                      <View style={styles.statCard}>
                        <Text style={styles.statLabel}>
                          DIAS TRABALHADOS
                        </Text>

                        <Text style={styles.statValue}>
                          {workingDays}/7
                        </Text>
                      </View>

                      <View style={styles.statCard}>
                        <Text style={styles.statLabel}>
                          CARGA SEMANAL VÁLIDA
                        </Text>

                        <Text style={styles.statValue}>
                          {Math.floor(totalMinutes / 60)}h
                          {totalMinutes % 60 > 0
                            ? ` ${totalMinutes % 60}min`
                            : ''}
                        </Text>
                      </View>
                    </View>

                    <Pressable
                      disabled={busy}
                      style={[
                        styles.secondaryButton,
                        busy && styles.disabled,
                      ]}
                      onPress={copyBusinessHours}
                    >
                      <Text style={styles.secondaryText}>
                        COPIAR HORÁRIOS DO ESTABELECIMENTO
                      </Text>
                    </Pressable>

                    {hasChanges ? (
                      <Text style={styles.warning}>
                        Existem alterações não salvas.
                      </Text>
                    ) : null}

                    <View style={styles.days}>
                      {WEEK_DAYS.map((weekDay) => {
                        const day = hours.find(
                          (item) =>
                            item.day_of_week === weekDay.value
                        );

                        if (!day) return null;

                        const business = getBusinessDay(
                          day.day_of_week
                        );

                        const validationError =
                          validateDay(day, business);

                        return (
                          <View
                            key={weekDay.value}
                            style={styles.dayCard}
                          >
                            <View style={styles.dayHeader}>
                              <View style={styles.headerInfo}>
                                <Text style={styles.dayName}>
                                  {weekDay.label}
                                </Text>

                                <Text style={styles.muted}>
                                  {business?.is_open
                                    ? `Estabelecimento: ${
                                        business.opening_time?.slice(0, 5)
                                      } – ${
                                        business.closing_time?.slice(0, 5)
                                      }`
                                    : 'Estabelecimento fechado'}
                                </Text>
                              </View>

                              <Switch
                                value={day.is_working}
                                disabled={
                                  busy ||
                                  (!business?.is_open &&
                                    !day.is_working)
                                }
                                onValueChange={(value) =>
                                  toggleDay(day, value)
                                }
                                accessibilityLabel={
                                  `Jornada de ${weekDay.label}`
                                }
                                trackColor={{
                                  false: '#444444',
                                  true: '#79643C',
                                }}
                                thumbColor={
                                  day.is_working
                                    ? GOLD
                                    : MUTED
                                }
                              />
                            </View>

                            {day.is_working ? (
                              <>
                                <View style={styles.fields}>
                                  <View style={styles.field}>
                                    <Text style={styles.label}>
                                      Entrada
                                    </Text>

                                    <TextInput
                                      style={styles.input}
                                      value={day.start_time ?? ''}
                                      editable={!busy}
                                      keyboardType="numeric"
                                      maxLength={5}
                                      placeholder="09:00"
                                      placeholderTextColor="#666666"
                                      onChangeText={(value) =>
                                        updateDay(day.day_of_week, {
                                          start_time: formatTime(value),
                                        })
                                      }
                                    />
                                  </View>

                                  <View style={styles.field}>
                                    <Text style={styles.label}>
                                      Saída
                                    </Text>

                                    <TextInput
                                      style={styles.input}
                                      value={day.end_time ?? ''}
                                      editable={!busy}
                                      keyboardType="numeric"
                                      maxLength={5}
                                      placeholder="18:00"
                                      placeholderTextColor="#666666"
                                      onChangeText={(value) =>
                                        updateDay(day.day_of_week, {
                                          end_time: formatTime(value),
                                        })
                                      }
                                    />
                                  </View>
                                </View>

                                {validationError ? (
                                  <Text style={styles.error}>
                                    {validationError}
                                  </Text>
                                ) : null}
                              </>
                            ) : (
                              <Text style={styles.muted}>
                                FOLGA — Sem atendimentos
                              </Text>
                            )}
                          </View>
                        );
                      })}
                    </View>

                    <View style={styles.notice}>
                      <Text style={styles.eyebrow}>
                        IMPORTANTE
                      </Text>

                      <Text style={styles.muted}>
                        A jornada representa os horários
                        regulares de trabalho. Intervalos,
                        férias e bloqueios serão configurados
                        separadamente.
                      </Text>
                    </View>

                    <Pressable
                      style={[
                        styles.secondaryButton,
                        (!hasChanges || busy) &&
                          styles.disabled,
                      ]}
                      disabled={!hasChanges || busy}
                      onPress={handleRestore}
                    >
                      <Text style={styles.secondaryText}>
                        DESCARTAR ALTERAÇÕES
                      </Text>
                    </Pressable>

                    <Pressable
                      style={[
                        styles.primaryButton,
                        !canSave && styles.disabled,
                      ]}
                      disabled={!canSave}
                      onPress={() => void handleSave()}
                    >
                      {saving ? (
                        <ActivityIndicator color={DARK} />
                      ) : (
                        <Text style={styles.primaryText}>
                          SALVAR JORNADA
                        </Text>
                      )}
                    </Pressable>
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
    gap: 15,
  },

  headerInfo: {
    flex: 1,
    gap: 6,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 10,
    letterSpacing: 2,
    fontWeight: '700',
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
    gap: 15,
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

  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },

  statCard: {
    flexGrow: 1,
    flexBasis: 120,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 6,
    padding: 16,
    gap: 10,
  },

  statLabel: {
    color: MUTED,
    fontSize: 10,
    letterSpacing: 1,
  },

  statValue: {
    color: GOLD,
    fontSize: 25,
    fontWeight: '800',
  },

  days: {
    gap: 12,
  },

  dayCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 8,
    padding: 16,
    gap: 15,
  },

  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  dayName: {
    color: LIGHT,
    fontSize: 16,
    fontWeight: '700',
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

  label: {
    color: LIGHT,
    fontSize: 12,
    fontWeight: '600',
  },

  input: {
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#383838',
    borderRadius: 5,
    color: LIGHT,
    padding: 12,
    fontSize: 18,
    minHeight: 48,
  },

  muted: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 20,
  },

  warning: {
    color: GOLD,
    fontSize: 12,
  },

  error: {
    color: '#F87171',
    fontSize: 12,
    lineHeight: 20,
  },

  messageBox: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#633333',
    padding: 14,
    borderRadius: 6,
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

  secondaryButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 5,
    padding: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },

  secondaryText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 1,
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
  },

  disabled: {
    opacity: 0.4,
  },
});
