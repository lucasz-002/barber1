import { supabase } from '@/lib/supabase';

import type {
  Appointment,
} from '@/types/appointment';

import type {
  ClientAppointment,
  ClientAppointmentsParams,
} from '@/types/client-appointment';

export async function getClientAppointments(
  params: ClientAppointmentsParams = {}
): Promise<ClientAppointment[]> {

  const { data, error } = await supabase.rpc(
    'get_client_appointments',
    {
      p_history: params.history ?? false,
      p_limit: params.limit ?? 30,
      p_offset: params.offset ?? 0,
    }
  );

  if (error) throw error;

  return ((data ?? []) as ClientAppointment[])
    .map(item => ({
      ...item,
      service_price: Number(item.service_price),
      duration_minutes: Number(item.duration_minutes),
      total_count: Number(item.total_count),
    }));
}

export async function cancelClientAppointment(
  appointmentId: string,
  reason?: string
): Promise<Appointment> {

  const { data, error } = await supabase.rpc(
    'cancel_client_appointment',
    {
      p_appointment_id: appointmentId,
      p_reason: reason ?? null,
    }
  );

  if (error) throw error;

  if (!data) {
    throw new Error(
      'Não foi possível cancelar o agendamento.'
    );
  }

  return data as Appointment;
}