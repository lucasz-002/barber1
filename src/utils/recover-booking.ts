import {
  readBookingRequest,
  clearBookingRequest,
} from '@/utils/booking-request';

import {
  recoverAppointment,
  discardBookingRequest,
} from '@/services/appointment-api';

import type {
  Appointment,
} from '@/types/appointment';

type BookingScope = 'client' | 'admin';

export type BookingRecovery =
  | { status: 'none' }
  | { status: 'pending' }
  | { status: 'discarded' }
  | {
      status: 'recovered';
      appointment: Appointment;
    };

export async function recoverBooking(
  userId: string,
  scope: BookingScope
): Promise<BookingRecovery> {

  const request = await readBookingRequest(
    userId,
    scope
  );

  if (!request) {
    return { status: 'none' };
  }

  const appointment = await recoverAppointment(
    request.id
  );

  if (!appointment?.id) {
    return { status: 'pending' };
  }

  await clearBookingRequest(
    userId,
    scope,
    request.id
  ).catch(() => {});

  return {
    status: 'recovered',
    appointment,
  };
}

export async function discardPendingBooking(
  userId: string,
  scope: BookingScope
): Promise<BookingRecovery> {

  const request = await readBookingRequest(
    userId,
    scope
  );

  if (!request) {
    return { status: 'none' };
  }

  const discarded = await discardBookingRequest(
    request.id
  );

  if (discarded) {

    await clearBookingRequest(
      userId,
      scope,
      request.id
    );

    return {
      status: 'discarded',
    };
  }

  const appointment = await recoverAppointment(
    request.id
  );

  if (!appointment?.id) {
    return {
      status: 'pending',
    };
  }

  await clearBookingRequest(
    userId,
    scope,
    request.id
  ).catch(() => {});

  return {
    status: 'recovered',
    appointment,
  };
}