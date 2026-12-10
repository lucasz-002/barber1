import { supabase } from '@/lib/supabase';

import type {
  Appointment,
  AppointmentStatus,
} from '@/types/appointment';

import type {
  AppointmentStatusHistory,
} from '@/types/appointment-history';

import type {
  ProfessionalAppointment,
} from '@/types/professional-appointment';

export type ProfessionalStatusAction =
  Extract<
    AppointmentStatus,
    'in_progress' | 'completed' | 'no_show'
  >;

// IDENTIFICAR PROFISSIONAL

export async function getCurrentProfessionalId():
  Promise<string | null> {

  const { data, error } = await supabase.rpc(
    'get_current_professional_id'
  );

  if (error) {
    throw error;
  }

  return data ?? null;

}

// CONSULTAR AGENDA

export async function getProfessionalAppointments(
  startsAt: string,
  endsAt: string
): Promise<ProfessionalAppointment[]> {

  const { data, error } = await supabase.rpc(

    'get_professional_appointments',

    {
      p_starts_at: startsAt,
      p_ends_at: endsAt,
    }

  );

  if (error) {
    throw error;
  }

  return data ?? [];

}

// ATUALIZAR STATUS

export async function updateProfessionalAppointmentStatus(
  appointmentId: string,
  newStatus: ProfessionalStatusAction
): Promise<Appointment> {

  const { data, error } = await supabase.rpc(

    'update_professional_appointment_status',

    {
      p_appointment_id: appointmentId,
      p_new_status: newStatus,
    }

  );

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      'Não foi possível atualizar o atendimento.'
    );
  }

  return data;

}

// CONSULTAR HISTÓRICO

export async function getProfessionalAppointmentHistory(
  appointmentId: string
): Promise<AppointmentStatusHistory[]> {

  const { data, error } = await supabase.rpc(

    'get_professional_appointment_history',

    {
      p_appointment_id: appointmentId,
    }

  );

  if (error) {
    throw error;
  }

  return data ?? [];

}