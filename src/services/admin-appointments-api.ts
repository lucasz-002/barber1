import { supabase } from '@/lib/supabase';

import type {
  AdminAppointment,
} from '@/types/admin-appointment';

import type {
  Appointment,
} from '@/types/appointment';

import type {
  AppointmentStatusHistory,
  UpdateAppointmentStatusParams,
} from '@/types/appointment-history';

export async function getAdminAppointments(
  startsAt: string,
  endsAt: string
): Promise<AdminAppointment[]> {

  const { data, error } = await supabase.rpc(
    'get_admin_appointments',
    {
      p_starts_at: startsAt,
      p_ends_at: endsAt,
    }
  );

  if (error) throw error;

  return data ?? [];
}

export async function updateAppointmentStatus(
  params: UpdateAppointmentStatusParams
): Promise<Appointment> {

  const { data, error } = await supabase.rpc(
    'update_appointment_status',
    {
      p_appointment_id: params.appointmentId,
      p_new_status: params.newStatus,
      p_reason: params.reason ?? null,
    }
  );

  if (error) throw error;

  if (!data) {
    throw new Error(
      'Não foi possível atualizar o atendimento.'
    );
  }

  return data;
}

export async function getAppointmentStatusHistory(
  appointmentId: string
): Promise<AppointmentStatusHistory[]> {

  const { data, error } = await supabase.rpc(
    'get_appointment_status_history',
    {
      p_appointment_id: appointmentId,
    }
  );

  if (error) throw error;

  return data ?? [];
}