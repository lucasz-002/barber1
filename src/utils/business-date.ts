import { DateTime } from 'luxon';

import { BUSINESS_TIMEZONE } from '@/constants/business';

export function getBusinessToday(): string {
  return DateTime.now()
    .setZone(BUSINESS_TIMEZONE)
    .toFormat('yyyy-MM-dd');
}

export function isValidBusinessDate(
  value: string
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = DateTime.fromISO(value, {
    zone: BUSINESS_TIMEZONE,
  });

  return (
    date.isValid &&
    date.toFormat('yyyy-MM-dd') === value
  );
}

export function isValidBusinessTime(
  value: string
): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function businessDateTimeToISO(
  date: string,
  time: string
): string {
  if (
    !isValidBusinessDate(date) ||
    !isValidBusinessTime(time)
  ) {
    throw new Error('Data ou horário inválido.');
  }

  const value = DateTime.fromISO(
    `${date}T${time}`,
    {
      zone: BUSINESS_TIMEZONE,
    }
  );

  const result = value.toUTC().toISO();

  if (!value.isValid || !result) {
    throw new Error('Data ou horário inválido.');
  }

  return result;
}

export function nextBusinessDate(
  date: string
): string {
  if (!isValidBusinessDate(date)) {
    throw new Error('Data inválida.');
  }

  return DateTime.fromISO(date, {
    zone: BUSINESS_TIMEZONE,
  })
    .plus({ days: 1 })
    .toFormat('yyyy-MM-dd');
}

export function previousBusinessDate(
  date: string
): string {
  if (!isValidBusinessDate(date)) {
    throw new Error('Data inválida.');
  }

  return DateTime.fromISO(date, {
    zone: BUSINESS_TIMEZONE,
  })
    .minus({ days: 1 })
    .toFormat('yyyy-MM-dd');
}

export function getBusinessDate(
  iso: string
): string {
  return DateTime.fromISO(iso, {
    setZone: true,
  })
    .setZone(BUSINESS_TIMEZONE)
    .toFormat('yyyy-MM-dd');
}

export function getBusinessTime(
  iso: string
): string {
  return DateTime.fromISO(iso, {
    setZone: true,
  })
    .setZone(BUSINESS_TIMEZONE)
    .toFormat('HH:mm');
}

export function formatBusinessDate(
  iso: string
): string {
  return DateTime.fromISO(iso, {
    setZone: true,
  })
    .setZone(BUSINESS_TIMEZONE)
    .toFormat('dd/MM/yyyy');
}

export function formatBusinessDateTime(
  iso: string
): string {
  return DateTime.fromISO(iso, {
    setZone: true,
  })
    .setZone(BUSINESS_TIMEZONE)
    .toFormat("dd/MM/yyyy 'às' HH:mm");
}