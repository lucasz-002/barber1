import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { DateTime } from 'luxon';

import {
  COLORS,
  styles,
  FinanceCard,
  FinanceOptions,
  FinanceButton,
  getErrorMessage,
} from '@/components/finance-ui';

import {
  getBookingSettings,
} from '@/services/availability-api';

import {
  getFinancialDashboard,
} from '@/services/financial-dashboard-api';

import {
  BUSINESS_TIMEZONE,
} from '@/constants/business';

import type {
  FinancialDashboard,
  FinancialDateRange,
  FinancialPeriod,
} from '@/types/financial-dashboard';

const PERIODS: {
  value: FinancialPeriod;
  label: string;
}[] = [

  { value: 'today', label: 'Hoje' },
  { value: 'week', label: 'Esta semana' },
  { value: 'month', label: 'Este mês' },
  { value: 'year', label: 'Este ano' },
  { value: 'custom', label: 'Personalizado' },

];

export function getPeriodRange(
  period: Exclude<FinancialPeriod, 'custom'>,
  timezone: string
): FinancialDateRange {

  const now = DateTime.now().setZone(timezone);

  let start = now.startOf('day');

  if (period === 'week') {
    start = now.startOf('week');
  }

  if (period === 'month') {
    start = now.startOf('month');
  }

  if (period === 'year') {
    start = now.startOf('year');
  }

  return {
    startDate: start.toFormat('yyyy-MM-dd'),
    endDate: now.toFormat('yyyy-MM-dd'),
  };

}

function maskDate(value: string) {

  return value
    .replace(/\D/g, '')
    .slice(0, 8)
    .replace(/^(\d{2})(\d)/, '$1/$2')
    .replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2');

}

function displayDate(value: string) {

  return DateTime
    .fromISO(value, { zone: 'UTC' })
    .toFormat('dd/MM/yyyy');

}

export function useFinancialDashboard() {

  const [data, setData] =
    useState<FinancialDashboard | null>(null);

  const [period, setPeriod] =
    useState<FinancialPeriod>('month');

  const [customRange, setCustomRange] =
    useState<FinancialDateRange | null>(null);

  const [range, setRange] =
    useState<FinancialDateRange | null>(null);

  const [timezone, setTimezone] =
    useState(BUSINESS_TIMEZONE);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useFocusEffect(
    useCallback(() => {

      let active = true;
      void reloadKey;

      const timer = setTimeout(async () => {

        setLoading(true);
        setError('');

        try {

          const settings = await getBookingSettings();

          const selectedRange =
            period === 'custom' && customRange
              ? customRange
              : getPeriodRange(
                  period === 'custom' ? 'month' : period,
                  settings.timezone
                );

          const result = await getFinancialDashboard(
            selectedRange
          );

          if (!active) return;

          setTimezone(settings.timezone);
          setRange(selectedRange);
          setData(result);

        } catch (err) {

          if (!active) return;

          setData(null);
          setError(getErrorMessage(err));

        } finally {

          if (active) setLoading(false);

        }

      }, 0);

      return () => {
        active = false;
        clearTimeout(timer);
      };

    }, [period, customRange, reloadKey])
  );

  function refresh() {
    setLoading(true);
    setReloadKey(value => value + 1);
  }

  function changePeriod(value: FinancialPeriod) {

    if (value === 'custom' || value === period) {
      return;
    }

    setLoading(true);
    setPeriod(value);

  }

  function applyCustomRange(value: FinancialDateRange) {

    setLoading(true);
    setCustomRange(value);
    setPeriod('custom');

  }

  return {

    data,
    period,
    range,
    timezone,
    loading,
    error,

    refresh,
    changePeriod,
    applyCustomRange,

  };

}

interface PeriodProps {

  period: FinancialPeriod;

  range: FinancialDateRange | null;

  timezone: string;

  loading: boolean;

  onChange: (value: FinancialPeriod) => void;

  onApplyCustom: (range: FinancialDateRange) => void;

  onRefresh: () => void;

}

export function FinancialPeriodSelector({
  period,
  range,
  timezone,
  loading,
  onChange,
  onApplyCustom,
  onRefresh,
}: PeriodProps) {

  const [customOpen, setCustomOpen] = useState(false);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [error, setError] = useState('');

  function selectPeriod(value: FinancialPeriod) {

    setError('');

    if (value === 'custom') {

      setStartDate(
        range ? displayDate(range.startDate) : ''
      );

      setEndDate(
        range ? displayDate(range.endDate) : ''
      );

      setCustomOpen(true);

      return;

    }

    setCustomOpen(false);
    onChange(value);

  }

  function apply() {

    const start = DateTime.fromFormat(
      startDate,
      'dd/MM/yyyy',
      { zone: timezone }
    );

    const end = DateTime.fromFormat(
      endDate,
      'dd/MM/yyyy',
      { zone: timezone }
    );

    if (
      !start.isValid ||
      !end.isValid ||
      start.toFormat('dd/MM/yyyy') !== startDate ||
      end.toFormat('dd/MM/yyyy') !== endDate
    ) {
      setError('Informe datas válidas.');
      return;
    }

    const days = end.diff(start, 'days').days;

    if (days < 0 || days > 365) {
      setError(
        'Selecione um intervalo de até 366 dias.'
      );
      return;
    }

    const today = DateTime.now()
      .setZone(timezone)
      .startOf('day');

    if (end.toMillis() > today.toMillis()) {
      setError('A data final não pode ser futura.');
      return;
    }

    onApplyCustom({
      startDate: start.toFormat('yyyy-MM-dd'),
      endDate: end.toFormat('yyyy-MM-dd'),
    });

    setError('');
    setCustomOpen(false);

  }

  return (
    <FinanceCard>

      <Text style={styles.sectionTitle}>
        Período da consulta
      </Text>

      <FinanceOptions
        options={PERIODS}
        value={customOpen ? 'custom' : period}
        onChange={selectPeriod}
        disabled={loading}
      />

      {range && (
        <Text style={styles.muted}>
          {displayDate(range.startDate)}
          {' até '}
          {displayDate(range.endDate)}
        </Text>
      )}

      {customOpen && (
        <>

          <View style={styles.divider} />

          <Text style={styles.label}>
            Data inicial
          </Text>

          <TextInput
            value={startDate}
            onChangeText={v => setStartDate(maskDate(v))}
            placeholder="DD/MM/AAAA"
            placeholderTextColor={COLORS.muted}
            keyboardType="numeric"
            maxLength={10}
            style={styles.input}
          />

          <Text style={styles.label}>
            Data final
          </Text>

          <TextInput
            value={endDate}
            onChangeText={v => setEndDate(maskDate(v))}
            placeholder="DD/MM/AAAA"
            placeholderTextColor={COLORS.muted}
            keyboardType="numeric"
            maxLength={10}
            style={styles.input}
          />

          {!!error && (
            <Text style={styles.error}>{error}</Text>
          )}

          <FinanceButton
            label="APLICAR PERÍODO"
            onPress={apply}
            disabled={loading}
          />

          <FinanceButton
            label="CANCELAR"
            variant="outline"
            onPress={() => setCustomOpen(false)}
          />

        </>
      )}

      <FinanceButton
        label="ATUALIZAR DADOS"
        variant="outline"
        disabled={loading}
        onPress={onRefresh}
      />

    </FinanceCard>
  );

}