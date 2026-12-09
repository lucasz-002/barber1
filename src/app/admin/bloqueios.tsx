import { router, useFocusEffect } from 'expo-router';

import { useCallback, useEffect, useState } from 'react';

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

import { getProfessionals } from '@/services/professional-api';

import {
  getScheduleBlocks,
  createScheduleBlock,
  updateScheduleBlock,
  toggleScheduleBlockStatus,
} from '@/services/schedule-blocks-api';

import {
  SCHEDULE_BLOCK_REASONS,
} from '@/types/schedule-block';

import type {
  ScheduleBlockReason,
  ScheduleBlockWithProfessional,
  ScheduleBlockFormData,
} from '@/types/schedule-block';

import type { Professional } from '@/types/professional';

import {
  getBusinessToday,
  isValidBusinessDate,
  isValidBusinessTime,
  businessDateTimeToISO,
  nextBusinessDate,
  previousBusinessDate,
  getBusinessDate,
  getBusinessTime,
  formatBusinessDateTime,
} from '@/utils/business-date';

const GOLD = '#C8A45D';
const DARK = '#0B0B0B';
const CARD = '#171717';
const LIGHT = '#F3EFE7';
const MUTED = '#AAAAAA';
const DANGER = '#F87171';

type ScopeFilter = 'all' | 'business' | 'professional';

type StatusFilter =
  | 'all'
  | 'active'
  | 'inactive';

type PeriodFilter =
  | 'all'
  | 'upcoming'
  | 'current'
  | 'past';

function getReasonLabel(
  reason: ScheduleBlockReason
): string {
  return (
    SCHEDULE_BLOCK_REASONS.find(
      (item) => item.value === reason
    )?.label ?? 'Outro motivo'
  );
}

function formatTimeInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);

  if (digits.length <= 2) return digits;

  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

function formatDateInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);

  if (digits.length <= 4) return digits;

  if (digits.length <= 6) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }

  return (
    `${digits.slice(0, 4)}-` +
    `${digits.slice(4, 6)}-` +
    digits.slice(6)
  );
}

function getErrorMessage(error: unknown): string {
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

function getBlockPeriod(
  block: ScheduleBlockWithProfessional
): string {
  if (!block.all_day) {
    return (
      `${formatBusinessDateTime(block.starts_at)} até ` +
      formatBusinessDateTime(block.ends_at)
    );
  }

  const start = getBusinessDate(block.starts_at);

  const end = previousBusinessDate(
    getBusinessDate(block.ends_at)
  );

  const format = (value: string) =>
    value.split('-').reverse().join('/');

  return start === end
    ? `${format(start)} • Dia inteiro`
    : `${format(start)} até ${format(end)} • Dias inteiros`;
}

interface FilterOption<T extends string> {
  value: T;
  label: string;
}

interface FilterProps<T extends string> {
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}

function FilterButtons<T extends string>({
  options,
  value,
  onChange,
  disabled,
}: FilterProps<T>) {
  return (
    <View style={styles.options}>
      {options.map((option) => (
        <Pressable
          key={option.value}
          disabled={disabled}
          onPress={() => onChange(option.value)}
          style={[
            styles.option,
            value === option.value &&
              styles.selectedOption,
          ]}
        >
          <Text
            style={[
              styles.optionText,
              value === option.value &&
                styles.selectedOptionText,
            ]}
          >
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function AdminScheduleBlocksScreen() {
  const [blocks, setBlocks] =
    useState<ScheduleBlockWithProfessional[]>([]);

  const [professionals, setProfessionals] =
    useState<Professional[]>([]);

  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  const [changingStatus, setChangingStatus] =
    useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formError, setFormError] = useState('');

  const [search, setSearch] = useState('');

  const [scopeFilter, setScopeFilter] =
    useState<ScopeFilter>('all');

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>('all');

  const [periodFilter, setPeriodFilter] =
    useState<PeriodFilter>('all');

  const [modalVisible, setModalVisible] =
    useState(false);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [confirmId, setConfirmId] =
    useState<string | null>(null);

  const [professionalId, setProfessionalId] =
    useState<string | null>(null);

  const [title, setTitle] = useState('');

  const [reason, setReason] =
    useState<ScheduleBlockReason>('other');

  const [description, setDescription] = useState('');

  const [startDate, setStartDate] =
    useState(getBusinessToday);

  const [endDate, setEndDate] =
    useState(getBusinessToday);

  const [startTime, setStartTime] =
    useState('09:00');

  const [endTime, setEndTime] =
    useState('18:00');

  const [allDay, setAllDay] = useState(true);
  const [active, setActive] = useState(true);

  const [now, setNow] = useState(() => Date.now());

useEffect(() => {
  const timer = setInterval(() => {
    setNow(Date.now());
  }, 1000);

  return () => clearInterval(timer);
}, []);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      Promise.all([
        getScheduleBlocks(),
        getProfessionals(),
      ])
        .then(([blockData, professionalData]) => {
          if (!mounted) return;

          setBlocks(blockData);
          setProfessionals(professionalData);
          setLoaded(true);
          setError('');
        })
        .catch((err) => {
          console.error(err);

          if (mounted) {
            setLoaded(false);
            setError(
              'Não foi possível carregar os bloqueios.'
            );
          }
        })
        .finally(() => {
          if (mounted) setLoading(false);
        });

      return () => {
        mounted = false;
      };
    }, [])
  );

  async function loadData() {
    setLoading(true);
    setError('');

    try {
      const [blockData, professionalData] =
        await Promise.all([
          getScheduleBlocks(),
          getProfessionals(),
        ]);

      setBlocks(blockData);
      setProfessionals(professionalData);
      setLoaded(true);
    } catch (err) {
      console.error(err);

      setLoaded(false);
      setError(
        'Não foi possível atualizar os bloqueios.'
      );
    } finally {
      setLoading(false);
    }
  }

  const busy =
    loading || saving || changingStatus;

  const activeCount = blocks.filter(
    (block) => block.active
  ).length;

  const businessCount = blocks.filter(
    (block) =>
      block.active &&
      block.professional_id === null
  ).length;

  const professionalCount = blocks.filter(
    (block) =>
      block.active &&
      block.professional_id !== null
  ).length;

  const filteredBlocks = blocks.filter((block) => {
    const query = search.trim().toLowerCase();

    const matchesSearch = [
      block.title,
      block.description ?? '',
      block.professionals?.name ?? '',
      getReasonLabel(block.reason),
      block.professional_id === null
        ? 'Todo o estabelecimento'
        : '',
    ]
      .join(' ')
      .toLowerCase()
      .includes(query);

    const matchesScope =
      scopeFilter === 'all' ||
      (
        scopeFilter === 'business' &&
        block.professional_id === null
      ) ||
      (
        scopeFilter === 'professional' &&
        block.professional_id !== null
      );

    const matchesStatus =
      statusFilter === 'all' ||
      (
        statusFilter === 'active' &&
        block.active
      ) ||
      (
        statusFilter === 'inactive' &&
        !block.active
      );

    const starts = Date.parse(block.starts_at);
    const ends = Date.parse(block.ends_at);

    const matchesPeriod =
      periodFilter === 'all' ||
      (
        periodFilter === 'upcoming' &&
        starts > now
      ) ||
      (
        periodFilter === 'current' &&
        starts <= now &&
        ends > now
      ) ||
      (
        periodFilter === 'past' &&
        ends <= now
      );

    return (
      matchesSearch &&
      matchesScope &&
      matchesStatus &&
      matchesPeriod
    );
  });

  function openCreateModal() {
    const today = getBusinessToday();

    setEditingId(null);
    setProfessionalId(null);
    setTitle('');
    setReason('other');
    setDescription('');
    setStartDate(today);
    setEndDate(today);
    setStartTime('09:00');
    setEndTime('18:00');
    setAllDay(true);
    setActive(true);

    setError('');
    setSuccess('');
    setFormError('');
    setConfirmId(null);

    setModalVisible(true);
  }

  function openEditModal(
    block: ScheduleBlockWithProfessional
  ) {
    setEditingId(block.id);
    setProfessionalId(block.professional_id);
    setTitle(block.title);
    setReason(block.reason);
    setDescription(block.description ?? '');

    setStartDate(
      getBusinessDate(block.starts_at)
    );

    setEndDate(
      block.all_day
        ? previousBusinessDate(
            getBusinessDate(block.ends_at)
          )
        : getBusinessDate(block.ends_at)
    );

    setStartTime(
      getBusinessTime(block.starts_at)
    );

    setEndTime(
      block.all_day
        ? '18:00'
        : getBusinessTime(block.ends_at)
    );

    setAllDay(block.all_day);
    setActive(block.active);

    setError('');
    setSuccess('');
    setFormError('');
    setConfirmId(null);

    setModalVisible(true);
  }

  function closeModal() {
    if (saving) return;

    setModalVisible(false);
    setFormError('');
  }

  function buildPayload(): ScheduleBlockFormData {
    const cleanTitle = title.trim();

    if (
      cleanTitle.length < 3 ||
      cleanTitle.length > 100
    ) {
      throw new Error(
        'O título deve possuir entre 3 e 100 caracteres.'
      );
    }

    if (description.trim().length > 1000) {
      throw new Error(
        'A descrição deve possuir até 1000 caracteres.'
      );
    }

    if (
      !isValidBusinessDate(startDate) ||
      !isValidBusinessDate(endDate)
    ) {
      throw new Error(
        'Informe datas válidas no formato AAAA-MM-DD.'
      );
    }

    if (endDate < startDate) {
      throw new Error(
        'A data final não pode ser anterior à inicial.'
      );
    }

    if (
      professionalId !== null &&
      !professionals.some(
        (item) => item.id === professionalId
      )
    ) {
      throw new Error(
        'Selecione um profissional válido.'
      );
    }

    let startsAt: string;
    let endsAt: string;

    if (allDay) {
      startsAt = businessDateTimeToISO(
        startDate,
        '00:00'
      );

      endsAt = businessDateTimeToISO(
        nextBusinessDate(endDate),
        '00:00'
      );
    } else {
      if (
        !isValidBusinessTime(startTime) ||
        !isValidBusinessTime(endTime)
      ) {
        throw new Error(
          'Informe horários válidos no formato HH:MM.'
        );
      }

      startsAt = businessDateTimeToISO(
        startDate,
        startTime
      );

      endsAt = businessDateTimeToISO(
        endDate,
        endTime
      );
    }

    if (
      Date.parse(endsAt) <= Date.parse(startsAt)
    ) {
      throw new Error(
        'O término deve ser posterior ao início.'
      );
    }

    return {
      professional_id: professionalId,
      title: cleanTitle,
      reason,
      description: description.trim() || null,
      starts_at: startsAt,
      ends_at: endsAt,
      all_day: allDay,
      active,
    };
  }

  async function handleSave() {
    if (busy) return;

    setFormError('');

    let payload: ScheduleBlockFormData;

    try {
      payload = buildPayload();
    } catch (err) {
      setFormError(getErrorMessage(err));
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      if (editingId) {
        await updateScheduleBlock(
          editingId,
          payload
        );

        setSuccess(
          'Bloqueio atualizado com sucesso!'
        );
      } else {
        await createScheduleBlock(payload);

        setSuccess(
          'Bloqueio cadastrado com sucesso!'
        );
      }

      setModalVisible(false);

      await loadData();
    } catch (err) {
      console.error(err);
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(
    block: ScheduleBlockWithProfessional
  ) {
    if (busy) return;

    setChangingStatus(true);
    setError('');
    setSuccess('');

    try {
      await toggleScheduleBlockStatus(
        block.id,
        !block.active
      );

      setBlocks((current) =>
        current.map((item) =>
          item.id === block.id
            ? { ...item, active: !item.active }
            : item
        )
      );

      setSuccess(
        block.active
          ? 'Bloqueio desativado com sucesso!'
          : 'Bloqueio reativado com sucesso!'
      );

      setConfirmId(null);
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err));
    } finally {
      setChangingStatus(false);
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.replace('/admin')}
        >
          <Text style={styles.logo}>
            BAR<Text style={styles.gold}>BER</Text>
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.replace('/admin')}
        >
          <Text style={styles.backText}>
            VOLTAR AO PAINEL
          </Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <Text style={styles.eyebrow}>
          GESTÃO DE DISPONIBILIDADE
        </Text>

        <Text style={styles.title}>
          Bloqueios de agenda
        </Text>

        <Text style={styles.description}>
          Gerencie férias, folgas, feriados e
          indisponibilidades extraordinárias.
        </Text>

        <View style={styles.stats}>
          {[
            {
              label: 'TOTAL',
              value: blocks.length,
            },
            {
              label: 'ATIVOS',
              value: activeCount,
            },
            {
              label: 'GERAIS ATIVOS',
              value: businessCount,
            },
            {
              label: 'INDIVIDUAIS ATIVOS',
              value: professionalCount,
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
                {stat.value}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.toolbar}>
          <TextInput
            style={styles.searchInput}
            placeholder="Pesquisar bloqueios..."
            placeholderTextColor="#777777"
            value={search}
            onChangeText={setSearch}
          />

          <Pressable
            disabled={busy || !loaded}
            style={[
              styles.primaryButton,
              (busy || !loaded) && styles.disabled,
            ]}
            onPress={openCreateModal}
          >
            <Text style={styles.primaryText}>
              + NOVO BLOQUEIO
            </Text>
          </Pressable>
        </View>

        <View style={styles.filters}>
          <Text style={styles.label}>
            Abrangência
          </Text>

          <FilterButtons<ScopeFilter>
            value={scopeFilter}
            onChange={setScopeFilter}
            options={[
              { value: 'all', label: 'Todos' },
              { value: 'business', label: 'Gerais' },
              {
                value: 'professional',
                label: 'Individuais',
              },
            ]}
          />

          <Text style={styles.label}>
            Status
          </Text>

          <FilterButtons<StatusFilter>
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'Todos' },
              { value: 'active', label: 'Ativos' },
              {
                value: 'inactive',
                label: 'Inativos',
              },
            ]}
          />

          <Text style={styles.label}>
            Período
          </Text>

          <FilterButtons<PeriodFilter>
            value={periodFilter}
            onChange={setPeriodFilter}
            options={[
              { value: 'all', label: 'Todos' },
              {
                value: 'upcoming',
                label: 'Futuros',
              },
              {
                value: 'current',
                label: 'Em andamento',
              },
              {
                value: 'past',
                label: 'Encerrados',
              },
            ]}
          />
        </View>

        {error ? (
          <View style={styles.messageBox}>
            <Text style={styles.error}>
              {error}
            </Text>

            <Pressable
              disabled={busy}
              style={styles.secondaryButton}
              onPress={() => void loadData()}
            >
              <Text style={styles.secondaryText}>
                ATUALIZAR
              </Text>
            </Pressable>
          </View>
        ) : null}

        {success ? (
          <View style={styles.messageBox}>
            <Text style={styles.success}>
              {success}
            </Text>
          </View>
        ) : null}

        {loading ? (
          <View style={styles.loader}>
            <ActivityIndicator
              color={GOLD}
              size="large"
            />

            <Text style={styles.muted}>
              Carregando bloqueios...
            </Text>
          </View>
        ) : loaded ? (
          <>
            <Text style={styles.muted}>
              {filteredBlocks.length}
              {' bloqueio(s) encontrado(s)'}
            </Text>

            {filteredBlocks.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.cardTitle}>
                  Nenhum bloqueio encontrado
                </Text>

                <Text style={styles.muted}>
                  Cadastre um novo bloqueio ou
                  altere os filtros.
                </Text>
              </View>
            ) : (
              <View style={styles.grid}>
                {filteredBlocks.map((block) => {
                  const ended =
                    Date.parse(block.ends_at) <= now;

                  const started =
                    Date.parse(block.starts_at) <= now;

                  const periodLabel = ended
                    ? 'ENCERRADO'
                    : started
                      ? 'EM ANDAMENTO'
                      : 'FUTURO';

                  return (
                    <View
                      key={block.id}
                      style={styles.card}
                    >
                      <View style={styles.cardHeader}>
                        <View style={styles.flex}>
                          <Text style={styles.cardTitle}>
                            {block.title}
                          </Text>

                          <Text style={styles.gold}>
                            {getReasonLabel(block.reason)}
                          </Text>
                        </View>

                        <Text
                          style={[
                            styles.status,
                            {
                              color: block.active
                                ? '#4ADE80'
                                : MUTED,
                            },
                          ]}
                        >
                          {block.active
                            ? 'ATIVO'
                            : 'INATIVO'}
                        </Text>
                      </View>

                      <View style={styles.infoBox}>
                        <Text style={styles.eyebrow}>
                          ABRANGÊNCIA
                        </Text>

                        <Text style={styles.infoText}>
                          {block.professional_id === null
                            ? 'Todo o estabelecimento'
                            : block.professionals?.name ??
                              'Profissional vinculado'}
                        </Text>
                      </View>

                      <View style={styles.infoBox}>
                        <Text style={styles.eyebrow}>
                          PERÍODO
                        </Text>

                        <Text style={styles.infoText}>
                          {getBlockPeriod(block)}
                        </Text>

                        <Text style={styles.muted}>
                          {periodLabel}
                        </Text>
                      </View>

                      {block.description ? (
                        <Text style={styles.muted}>
                          {block.description}
                        </Text>
                      ) : null}

                      {confirmId === block.id ? (
                        <View style={styles.confirmBox}>
                          <Text style={styles.warning}>
                            {block.active
                              ? 'Desativar este bloqueio?'
                              : 'Reativar este bloqueio?'}
                          </Text>

                          <View style={styles.actions}>
                            <Pressable
                              disabled={busy}
                              style={styles.secondaryButton}
                              onPress={() =>
                                setConfirmId(null)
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
                              style={styles.primaryButton}
                              onPress={() =>
                                void handleToggle(block)
                              }
                            >
                              <Text style={styles.primaryText}>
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
                              openEditModal(block)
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
                            style={[
                              styles.secondaryButton,
                              block.active &&
                                styles.dangerButton,
                            ]}
                            onPress={() =>
                              setConfirmId(block.id)
                            }
                          >
                            <Text
                              style={[
                                styles.secondaryText,
                                block.active &&
                                  styles.error,
                              ]}
                            >
                              {block.active
                                ? 'DESATIVAR'
                                : 'REATIVAR'}
                            </Text>
                          </Pressable>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </>
        ) : null}
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <ScrollView
              contentContainerStyle={styles.modalContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.cardHeader}>
                <View style={styles.flex}>
                  <Text style={styles.eyebrow}>
                    CONFIGURAÇÃO DE AGENDA
                  </Text>

                  <Text style={styles.modalTitle}>
                    {editingId
                      ? 'Editar bloqueio'
                      : 'Novo bloqueio'}
                  </Text>
                </View>

                <Pressable
                  disabled={saving}
                  onPress={closeModal}
                  accessibilityLabel="Fechar modal"
                >
                  <Text style={styles.close}>
                    ×
                  </Text>
                </Pressable>
              </View>

              <Text style={styles.label}>
                Título do bloqueio
              </Text>

              <TextInput
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                editable={!saving}
                maxLength={100}
                placeholder="Ex.: Férias de janeiro"
                placeholderTextColor="#777777"
              />

              <Text style={styles.label}>
                Motivo
              </Text>

              <FilterButtons<ScheduleBlockReason>
                options={SCHEDULE_BLOCK_REASONS}
                value={reason}
                onChange={setReason}
                disabled={saving}
              />

              <Text style={styles.label}>
                Aplicar bloqueio para
              </Text>

              <View style={styles.options}>
                <Pressable
                  disabled={saving}
                  style={[
                    styles.option,
                    professionalId === null &&
                      styles.selectedOption,
                  ]}
                  onPress={() =>
                    setProfessionalId(null)
                  }
                >
                  <Text
                    style={[
                      styles.optionText,
                      professionalId === null &&
                        styles.selectedOptionText,
                    ]}
                  >
                    Todo o estabelecimento
                  </Text>
                </Pressable>

                {professionals
                  .filter(
                    (item) =>
                      item.active ||
                      item.id === professionalId
                  )
                  .map((item) => (
                    <Pressable
                      key={item.id}
                      disabled={saving}
                      style={[
                        styles.option,
                        professionalId === item.id &&
                          styles.selectedOption,
                      ]}
                      onPress={() =>
                        setProfessionalId(item.id)
                      }
                    >
                      <Text
                        style={[
                          styles.optionText,
                          professionalId === item.id &&
                            styles.selectedOptionText,
                        ]}
                      >
                        {item.name}
                        {!item.active
                          ? ' (Inativo)'
                          : ''}
                      </Text>
                    </Pressable>
                  ))}
              </View>

              {professionalId === null ? (
                <View style={styles.notice}>
                  <Text style={styles.warning}>
                    Este bloqueio afetará todos os
                    profissionais do estabelecimento.
                  </Text>
                </View>
              ) : null}

              <View style={styles.switchRow}>
                <View style={styles.flex}>
                  <Text style={styles.label}>
                    Dias inteiros
                  </Text>

                  <Text style={styles.muted}>
                    Bloquear integralmente as datas
                    selecionadas.
                  </Text>
                </View>

                <Switch
                  disabled={saving}
                  value={allDay}
                  onValueChange={setAllDay}
                  trackColor={{
                    false: '#444444',
                    true: GOLD,
                  }}
                  thumbColor={LIGHT}
                />
              </View>

              <View style={styles.fields}>
                <View style={styles.field}>
                  <Text style={styles.label}>
                    Data inicial
                  </Text>

                  <TextInput
                    style={styles.input}
                    value={startDate}
                    editable={!saving}
                    keyboardType="numeric"
                    maxLength={10}
                    placeholder="AAAA-MM-DD"
                    placeholderTextColor="#777777"
                    onChangeText={(value) =>
                      setStartDate(
                        formatDateInput(value)
                      )
                    }
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>
                    Data final
                  </Text>

                  <TextInput
                    style={styles.input}
                    value={endDate}
                    editable={!saving}
                    keyboardType="numeric"
                    maxLength={10}
                    placeholder="AAAA-MM-DD"
                    placeholderTextColor="#777777"
                    onChangeText={(value) =>
                      setEndDate(
                        formatDateInput(value)
                      )
                    }
                  />
                </View>
              </View>

              {allDay ? (
                <Text style={styles.muted}>
                  A data final também estará
                  integralmente bloqueada.
                </Text>
              ) : (
                <View style={styles.fields}>
                  <View style={styles.field}>
                    <Text style={styles.label}>
                      Horário inicial
                    </Text>

                    <TextInput
                      style={styles.input}
                      value={startTime}
                      editable={!saving}
                      keyboardType="numeric"
                      maxLength={5}
                      placeholder="09:00"
                      placeholderTextColor="#777777"
                      onChangeText={(value) =>
                        setStartTime(
                          formatTimeInput(value)
                        )
                      }
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>
                      Horário final
                    </Text>

                    <TextInput
                      style={styles.input}
                      value={endTime}
                      editable={!saving}
                      keyboardType="numeric"
                      maxLength={5}
                      placeholder="18:00"
                      placeholderTextColor="#777777"
                      onChangeText={(value) =>
                        setEndTime(
                          formatTimeInput(value)
                        )
                      }
                    />
                  </View>
                </View>
              )}

              <Text style={styles.label}>
                Observações (opcional)
              </Text>

              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                ]}
                value={description}
                onChangeText={setDescription}
                editable={!saving}
                multiline
                maxLength={1000}
                placeholder="Informações adicionais..."
                placeholderTextColor="#777777"
              />

              <View style={styles.switchRow}>
                <View style={styles.flex}>
                  <Text style={styles.label}>
                    Bloqueio ativo
                  </Text>

                  <Text style={styles.muted}>
                    Apenas bloqueios ativos serão
                    considerados na disponibilidade.
                  </Text>
                </View>

                <Switch
                  value={active}
                  disabled={saving}
                  onValueChange={setActive}
                  trackColor={{
                    false: '#444444',
                    true: GOLD,
                  }}
                  thumbColor={LIGHT}
                />
              </View>

              {formError ? (
                <Text style={styles.error}>
                  {formError}
                </Text>
              ) : null}

              <View style={styles.notice}>
                <Text style={styles.eyebrow}>
                  IMPORTANTE
                </Text>

                <Text style={styles.muted}>
                  Os horários são registrados no
                  fuso horário do estabelecimento.
                  Bloqueios podem se sobrepor.
                </Text>
              </View>

              <Pressable
                disabled={saving}
                style={[
                  styles.primaryButton,
                  saving && styles.disabled,
                ]}
                onPress={() => void handleSave()}
              >
                {saving ? (
                  <ActivityIndicator color={DARK} />
                ) : (
                  <Text style={styles.primaryText}>
                    SALVAR BLOQUEIO
                  </Text>
                )}
              </Pressable>

              <Pressable
                disabled={saving}
                style={styles.secondaryButton}
                onPress={closeModal}
              >
                <Text style={styles.secondaryText}>
                  CANCELAR
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK,
  },

  scrollContent: {
    flexGrow: 1,
  },

  header: {
    paddingHorizontal: 24,
    paddingVertical: 22,
    borderBottomWidth: 1,
    borderBottomColor: '#292929',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 15,
  },

  logo: {
    color: LIGHT,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 4,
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
    maxWidth: 1200,
    alignSelf: 'center',
    padding: 24,
    gap: 20,
  },

  eyebrow: {
    color: GOLD,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
  },

  title: {
    color: LIGHT,
    fontSize: 34,
    fontWeight: '800',
  },

  description: {
    color: MUTED,
    fontSize: 14,
    lineHeight: 23,
  },

  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },

  statCard: {
    flexGrow: 1,
    flexBasis: 135,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 8,
    padding: 18,
    gap: 12,
  },

  statLabel: {
    color: MUTED,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1,
  },

  statValue: {
    color: GOLD,
    fontSize: 30,
    fontWeight: '800',
  },

  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },

  searchInput: {
    flexGrow: 1,
    flexBasis: 200,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 6,
    padding: 14,
    color: LIGHT,
    fontSize: 14,
    minHeight: 48,
  },

  filters: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 8,
    padding: 18,
    gap: 12,
  },

  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  option: {
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 5,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: DARK,
  },

  selectedOption: {
    borderColor: GOLD,
    backgroundColor: GOLD,
  },

  optionText: {
    color: LIGHT,
    fontSize: 12,
    fontWeight: '600',
  },

  selectedOptionText: {
    color: DARK,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },

  card: {
    flexGrow: 1,
    flexBasis: 340,
    minWidth: 0,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 10,
    padding: 20,
    gap: 16,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },

  flex: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },

  cardTitle: {
    color: LIGHT,
    fontSize: 19,
    fontWeight: '700',
  },

  status: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },

  infoBox: {
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 6,
    padding: 14,
    gap: 8,
  },

  infoText: {
    color: LIGHT,
    fontSize: 14,
    lineHeight: 22,
  },

  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  primaryButton: {
    backgroundColor: GOLD,
    borderRadius: 5,
    paddingHorizontal: 18,
    paddingVertical: 14,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  primaryText: {
    color: DARK,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center',
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: GOLD,
    borderRadius: 5,
    padding: 13,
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
    borderColor: '#633333',
  },

  disabled: {
    opacity: 0.4,
  },

  muted: {
    color: MUTED,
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

  warning: {
    color: GOLD,
    fontSize: 12,
    lineHeight: 20,
  },

  messageBox: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 6,
    padding: 16,
    gap: 12,
  },

  confirmBox: {
    borderWidth: 1,
    borderColor: '#50432C',
    borderRadius: 6,
    padding: 12,
    gap: 12,
  },

  empty: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 8,
    padding: 32,
    alignItems: 'center',
    gap: 12,
  },

  loader: {
    padding: 50,
    alignItems: 'center',
    gap: 15,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.80)',
    alignItems: 'center',
    justifyContent: 'center',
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

  modalContent: {
    padding: 24,
    gap: 16,
  },

  modalTitle: {
    color: LIGHT,
    fontSize: 25,
    fontWeight: '800',
  },

  close: {
    color: MUTED,
    fontSize: 30,
    paddingHorizontal: 8,
  },

  label: {
    color: LIGHT,
    fontSize: 13,
    fontWeight: '600',
  },

  input: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#383838',
    borderRadius: 5,
    color: LIGHT,
    padding: 13,
    fontSize: 15,
    minHeight: 48,
  },

  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },

  fields: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },

  field: {
    flexGrow: 1,
    flexBasis: 120,
    minWidth: 0,
    gap: 8,
  },

  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: '#292929',
    borderRadius: 6,
    padding: 14,
    gap: 12,
  },

  notice: {
    backgroundColor: '#211D16',
    borderWidth: 1,
    borderColor: '#50432C',
    borderRadius: 6,
    padding: 14,
    gap: 8,
  },
});