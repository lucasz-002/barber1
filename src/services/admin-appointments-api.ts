import { supabase } from '@/lib/supabase';

import type {
  AdminAppointment,
} from '@/types/admin-appointment';

import type {
  Appointment,
  CreateAdminAppointmentParams,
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

export async function createAdminAppointment(
  params: CreateAdminAppointmentParams
): Promise<Appointment> {

  const { data, error } = await supabase.rpc(
    'create_admin_appointment_v2',
    {
      p_customer_id: params.customerId,
      p_professional_id: params.professionalId,
      p_service_id: params.serviceId,
      p_starts_at: params.startsAt,
      p_expected_price: params.expectedPrice,
      p_expected_duration_minutes:
        params.expectedDurationMinutes,
      p_request_id: params.requestId,
      p_client_notes: params.clientNotes ?? null,
    }
  );

  if (error) throw error;

  if (!data) {
    throw new Error(
      'Não foi possível criar o agendamento administrativo.'
    );
  }

  return data;
}