import { supabase } from '@/lib/supabase';

import type {
  Appointment,
  CreateAppointmentParams,
} from '@/types/appointment';

export async function getAppointments():
  Promise<Appointment[]> {

  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .order('starts_at', {
      ascending: true,
    });

  if (error) throw error;

  return data ?? [];
}

export async function getAppointmentById(
  id: string
): Promise<Appointment | null> {

  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;

  return data;
}

export async function getAppointmentsByPeriod(
  startsAt: string,
  endsAt: string
): Promise<Appointment[]> {

  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .lt('starts_at', endsAt)
    .gt('ends_at', startsAt)
    .order('starts_at', {
      ascending: true,
    });

  if (error) throw error;

  return data ?? [];
}

export async function createAppointment(
  params: CreateAppointmentParams
): Promise<Appointment> {

  const { data, error } = await supabase.rpc(
    'create_appointment',
    {
      p_professional_id: params.professionalId,
      p_service_id: params.serviceId,
      p_starts_at: params.startsAt,
      p_client_notes: params.clientNotes ?? null,
    }
  );

  if (error) throw error;

  if (!data) {
    throw new Error(
      'Não foi possível confirmar o agendamento.'
    );
  }

  return data;
}