
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  getBusinessHours,
  updateBusinessHours,
} from '@/services/business-hours-api';

import {
  WEEK_DAYS,
  type BusinessHoursFormData,
} from '@/types/business-hours';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';

function isValidTime(value: string | null): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(
    value ?? ''
  );
}

function toMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);

  return hours * 60 + minutes;
}

function formatTimeInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);

  if (digits.length <= 2) {
    return digits;
  }

  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

function validateDay(
  day: BusinessHoursFormData
): string | null {
  if (!day.is_open) return null;

  if (
    !isValidTime(day.opening_time) ||
    !isValidTime(day.closing_time)
  ) {
    return 'Informe horários válidos no formato HH:MM.';
  }

  if (
    toMinutes(day.closing_time!) <=
    toMinutes(day.opening_time!)
  ) {
    return 'O fechamento deve ser posterior à abertura.';
  }

  return null;
}

export default function BusinessHoursScreen() {
  const { width } = useWindowDimensions();

  const isWide = width >= 850;

  const [hours, setHours] =
    useState<BusinessHoursFormData[]>([]);

  const [originalHours, setOriginalHours] =
    useState<BusinessHoursFormData[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadHours = useCallback(async () => {
    const data = await getBusinessHours();

    if (data.length !== 7) {
      throw new Error(
        'A configuração deve possuir os sete dias da semana.'
      );
    }

    return data.map((day) => ({
      day_of_week: day.day_of_week,
      is_open: day.is_open,
      opening_time:
        day.opening_time?.slice(0, 5) ?? null,
      closing_time:
        day.closing_time?.slice(0, 5) ?? null,
    }));
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      loadHours()
        .then((data) => {
          if (!active) return;

          setHours(data);
          setOriginalHours(data);
          setError('');
          setSuccess('');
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
          if (active) {
            setLoading(false);
          }
        });

      return () => {
        active = false;
      };
    }, [loadHours])
  );

  async function handleReload() {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const data = await loadHours();

      setHours(data);
      setOriginalHours(data);
    } catch (err) {
      console.error(err);

      setError(
        'Não foi possível carregar os horários.'
      );
    } finally {
      setLoading(false);
    }
  }

  function updateDay(
    dayOfWeek: number,
    changes: Partial<BusinessHoursFormData>
  ) {
    setError('');
    setSuccess('');

    setHours((current) =>
      current.map((day) =>
        day.day_of_week === dayOfWeek
          ? { ...day, ...changes }
          : day
      )
    );
  }

  function toggleDay(
    day: BusinessHoursFormData,
    isOpen: boolean
  ) {
    updateDay(day.day_of_week, {
      is_open: isOpen,

      opening_time: isOpen
        ? day.opening_time ?? '09:00'
        : null,

      closing_time: isOpen
        ? day.closing_time ?? '18:00'
        : null,
    });
  }

  const hasChanges =
    JSON.stringify(hours) !==
    JSON.stringify(originalHours);

  const hasInvalidHours = hours.some(
    (day) => validateDay(day) !== null
  );

  const openDays = hours.filter(
    (day) => day.is_open
  ).length;

  const totalMinutes = hours.reduce(
    (total, day) => {
      if (
        !day.is_open ||
        validateDay(day) !== null
      ) {
        return total;
      }

      return (
        total +
        toMinutes(day.closing_time!) -
        toMinutes(day.opening_time!)
      );
    },
    0
  );

  const totalHours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;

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
    setSuccess('');
  }

  async function handleSave() {
    if (!canSave) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await updateBusinessHours(hours);

      setOriginalHours(
        hours.map((day) => ({ ...day }))
      );

      setSuccess(
        'Horários de funcionamento salvos com sucesso!'
      );
    } catch (err) {
      console.error(err);

      setError(
        'Não foi possível salvar os horários. Tente novamente.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Pressable
          disabled={saving}
          onPress={() => router.replace('/admin')}
        >
          <Text style={styles.logo}>
            BARBER<Text style={styles.gold}>.</Text>
          </Text>
        </Pressable>

        <Pressable
          disabled={saving}
          onPress={() => router.replace('/admin')}
        >
          <Text style={styles.backText}>
            VOLTAR AO PAINEL
          </Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <Text style={styles.eyebrow}>
          CONFIGURAÇÕES DO ESTABELECIMENTO
        </Text>

        <Text style={styles.title}>
          Horários de funcionamento
        </Text>

        <Text style={styles.description}>
          Configure os dias e horários em que o
          estabelecimento estará disponível para
          atendimento.
        </Text>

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
            <View style={styles.stats}>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>
                  DIAS ABERTOS
                </Text>

                <Text style={styles.statValue}>
                  {openDays}/7
                </Text>
              </View>

              <View style={styles.statCard}>
                <Text style={styles.statLabel}>
                  DIAS FECHADOS
                </Text>

                <Text style={styles.statValue}>
                  {7 - openDays}
                </Text>
              </View>

              <View style={styles.statCard}>
                <Text style={styles.statLabel}>
                  HORAS SEMANAIS VÁLIDAS
                </Text>

                <Text style={styles.statValue}>
                  {totalHours}h
                  {remainingMinutes > 0
                    ? ` ${remainingMinutes}min`
                    : ''}
                </Text>
              </View>
            </View>

            {error ? (
              <View style={styles.messageBox}>
                <Text style={styles.error}>
                  {error}
                </Text>

                {hours.length !== 7 ? (
                  <Pressable
                    style={styles.secondaryButton}
                    onPress={() => void handleReload()}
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

            {hasChanges ? (
              <View style={styles.messageBox}>
                <Text style={styles.warning}>
                  Existem alterações não salvas.
                </Text>
              </View>
            ) : null}

            <View style={styles.days}>
              {WEEK_DAYS.map((weekDay) => {
                const day = hours.find(
                  (item) =>
                    item.day_of_week === weekDay.value
                );

                if (!day) return null;

                const validationError =
                  validateDay(day);

                return (
                  <View
                    key={weekDay.value}
                    style={styles.dayCard}
                  >
                    <View style={styles.dayHeader}>
                      <View style={styles.dayInfo}>
                        <Text style={styles.dayName}>
                          {weekDay.label}
                        </Text>

                        <Text
                          style={[
                            styles.dayStatus,
                            {
                              color: day.is_open
                                ? GOLD
                                : MUTED,
                            },
                          ]}
                        >
                          {day.is_open
                            ? 'ABERTO'
                            : 'FECHADO'}
                        </Text>
                      </View>

                      <Switch
                        value={day.is_open}
                        disabled={busy}
                        onValueChange={(value) =>
                          toggleDay(day, value)
                        }
                        accessibilityLabel={
                          `Funcionamento de ${weekDay.label}`
                        }
                        trackColor={{
                          false: '#444444',
                          true: '#79643C',
                        }}
                        thumbColor={
                          day.is_open
                            ? GOLD
                            : '#AAAAAA'
                        }
                      />
                    </View>

                    {day.is_open ? (
                      <>
                        <View
                          style={[
                            styles.timeFields,
                            isWide &&
                              styles.timeFieldsWide,
                          ]}
                        >
                          <View style={styles.field}>
                            <Text style={styles.label}>
                              Abertura
                            </Text>

                            <TextInput
                              style={styles.input}
                              value={
                                day.opening_time ?? ''
                              }
                              editable={!busy}
                              keyboardType="numeric"
                              placeholder="09:00"
                              placeholderTextColor="#666666"
                              maxLength={5}
                              onChangeText={(value) =>
                                updateDay(
                                  day.day_of_week,
                                  {
                                    opening_time:
                                      formatTimeInput(value),
                                  }
                                )
                              }
                            />
                          </View>

                          <View style={styles.field}>
                            <Text style={styles.label}>
                              Fechamento
                            </Text>

                            <TextInput
                              style={styles.input}
                              value={
                                day.closing_time ?? ''
                              }
                              editable={!busy}
                              keyboardType="numeric"
                              placeholder="18:00"
                              placeholderTextColor="#666666"
                              maxLength={5}
                              onChangeText={(value) =>
                                updateDay(
                                  day.day_of_week,
                                  {
                                    closing_time:
                                      formatTimeInput(value),
                                  }
                                )
                              }
                            />
                          </View>
                        </View>

                        {validationError ? (
                          <Text style={styles.error}>
                            {validationError}
                          </Text>
                        ) : (
                          <Text style={styles.duration}>
                            {(
                              (
                                toMinutes(day.closing_time!) -
                                toMinutes(day.opening_time!)
                              ) / 60
                            ).toLocaleString('pt-BR', {
                              maximumFractionDigits: 2,
                            })}{' '}
                            horas de funcionamento
                          </Text>
                        )}
                      </>
                    ) : (
                      <Text style={styles.closedText}>
                        O estabelecimento não realizará
                        atendimentos neste dia.
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>

            <View style={styles.notice}>
              <Text style={styles.noticeTitle}>
                IMPORTANTE
              </Text>

              <Text style={styles.muted}>
                Estes horários representam o funcionamento
                geral do estabelecimento. Cada profissional
                terá sua própria jornada de trabalho,
                respeitando esses limites.
              </Text>
            </View>

            <View
              style={[
                styles.actions,
                isWide && styles.actionsWide,
              ]}
            >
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
                    SALVAR HORÁRIOS
                  </Text>
                )}
              </Pressable>
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK,
  },

  header: {
    minHeight: 76,
    paddingHorizontal: 24,
    paddingVertical: 18,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#292929',
    gap: 16,
  },

  logo: {
    color: LIGHT,
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: 3,
  },

  gold: {
    color: GOLD,
  },

  backText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },

  content: {
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
    padding: 24,
    paddingBottom: 60,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 11,
    letterSpacing: 2,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 12,
  },

  title: {
    color: LIGHT,
    fontSize: 34,
    fontWeight: '800',
  },

  description: {
    color: MUTED,
    fontSize: 14,
    lineHeight: 24,
    marginTop: 12,
    marginBottom: 30,
    maxWidth: 650,
  },

  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 25,
  },

  statCard: {
    flexGrow: 1,
    flexBasis: 140,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 8,
    padding: 20,
  },

  statLabel: {
    color: MUTED,
    fontSize: 10,
    letterSpacing: 1,
    marginBottom: 12,
  },

  statValue: {
    color: GOLD,
    fontSize: 28,
    fontWeight: '800',
  },

  days: {
    gap: 14,
  },

  dayCard: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 8,
    padding: 22,
    gap: 18,
  },

  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 15,
  },

  dayInfo: {
    flex: 1,
    gap: 6,
  },

  dayName: {
    color: LIGHT,
    fontSize: 19,
    fontWeight: '700',
  },

  dayStatus: {
    fontSize: 10,
    letterSpacing: 2,
    fontWeight: '700',
  },

  timeFields: {
    gap: 15,
  },

  timeFieldsWide: {
    flexDirection: 'row',
  },

  field: {
    flex: 1,
    gap: 8,
  },

  label: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '600',
  },

  input: {
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#383838',
    borderRadius: 5,
    paddingHorizontal: 16,
    paddingVertical: 13,
    color: LIGHT,
    fontSize: 20,
    minHeight: 52,
  },

  duration: {
    color: GOLD,
    fontSize: 12,
  },

  closedText: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 21,
  },

  muted: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 22,
  },

  loader: {
    padding: 50,
    alignItems: 'center',
    gap: 18,
  },

  messageBox: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 6,
    padding: 16,
    marginBottom: 16,
    gap: 12,
  },

  error: {
    color: '#F87171',
    fontSize: 13,
    lineHeight: 21,
  },

  success: {
    color: '#4ADE80',
    fontSize: 13,
    lineHeight: 21,
  },

  warning: {
    color: GOLD,
    fontSize: 13,
  },

  notice: {
    backgroundColor: '#211D16',
    borderWidth: 1,
    borderColor: '#50432C',
    borderRadius: 6,
    padding: 20,
    marginTop: 24,
    gap: 10,
  },

  noticeTitle: {
    color: GOLD,
    fontSize: 11,
    letterSpacing: 2,
    fontWeight: '700',
  },

  actions: {
    gap: 12,
    marginTop: 25,
  },

  actionsWide: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },

  primaryButton: {
    backgroundColor: GOLD,
    borderRadius: 5,
    paddingHorizontal: 25,
    paddingVertical: 17,
    minHeight: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },

  primaryText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 5,
    paddingHorizontal: 22,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },

  secondaryText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },

  disabled: {
    opacity: 0.4,
  },
});
