import type {
  AppointmentStatus,
} from '@/types/appointment';

export interface AppointmentStatusHistory {
  id: string;

  appointment_id: string;

  previous_status: AppointmentStatus | null;

  new_status: AppointmentStatus;

  changed_by: string;

  changed_by_name: string;

  reason: string | null;

  created_at: string;
}

export interface UpdateAppointmentStatusParams {
  appointmentId: string;

  newStatus: AppointmentStatus;

  reason?: string | null;
}